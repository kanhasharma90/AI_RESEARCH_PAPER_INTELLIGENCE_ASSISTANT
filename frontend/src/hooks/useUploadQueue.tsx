import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  ApiError,
  getIngestJob,
  getIngestStatus,
  uploadPaper,
} from "../services/api";
import { formatBytes } from "../lib/format";
import type { IngestJob } from "../types/api";

export type ItemStatus = "waiting" | "uploading" | "processing" | "completed" | "failed";

export interface UploadItem {
  id: number;
  file: File;
  status: ItemStatus;
  /** 0 to 1, upload progress only. */
  progress: number;
  message?: string;
  errorCode?: string;
  paperId?: string;
  pages?: number | null;
  chunks?: number | null;
  /** True when trying again could plausibly succeed. */
  retryable: boolean;
}

interface UploadQueue {
  items: UploadItem[];
  limitBytes: number;
  activeCount: number;
  addFiles: (files: File[]) => Promise<void>;
  retry: (id: number) => void;
  remove: (id: number) => void;
  clearFinished: () => void;
}

const DEFAULT_LIMIT_BYTES = 50 * 1024 * 1024;
const POLL_MS = 1000;
const BUSY_RECHECK_MS = 2000;
const MAX_POLL_FAILURES = 5;

/** Server error codes where the same file can't succeed without a change. */
const PERMANENT_CODES = new Set([
  "not_pdf",
  "empty",
  "too_large",
  "encrypted",
  "invalid_pdf",
  "no_text",
  "duplicate",
  "duplicate_file",
  "stale_files",
  "bad_name",
]);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const Context = createContext<UploadQueue | null>(null);

export function UploadQueueProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [limitBytes, setLimitBytes] = useState(DEFAULT_LIMIT_BYTES);
  const [tick, setTick] = useState(0);
  const nextId = useRef(1);
  const running = useRef(false);

  const patch = useCallback((id: number, changes: Partial<UploadItem>) => {
    setItems((all) => all.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }, []);

  // The size limit is owned by the backend, so ask it rather than hardcode.
  useEffect(() => {
    getIngestStatus()
      .then((status) => setLimitBytes(status.max_upload_bytes))
      .catch(() => undefined);
  }, []);

  const fail = useCallback(
    (id: number, error: unknown) => {
      const code =
        error instanceof ApiError
          ? (error.code ?? (error.kind === "network" ? "network" : "failed"))
          : "failed";
      patch(id, {
        status: "failed",
        message: error instanceof Error ? error.message : "The upload failed.",
        errorCode: code,
        retryable: !PERMANENT_CODES.has(code),
        // For duplicates the backend names the paper that already exists.
        ...(error instanceof ApiError && error.paperId ? { paperId: error.paperId } : {}),
      });
    },
    [patch],
  );

  const finishFromJob = useCallback(
    (id: number, job: IngestJob) => {
      if (job.status === "completed") {
        patch(id, {
          status: "completed",
          progress: 1,
          message: job.message ?? "Added to the library.",
          paperId: job.paper_id,
          pages: job.pages,
          chunks: job.chunks,
          retryable: false,
        });
      } else {
        const code = job.error_code ?? "failed";
        patch(id, {
          status: "failed",
          message: job.message ?? "Ingestion failed.",
          errorCode: code,
          paperId: job.paper_id,
          retryable: !PERMANENT_CODES.has(code),
        });
      }
    },
    [patch],
  );

  const processItem = useCallback(
    async (item: UploadItem) => {
      // Don't upload a large file just to be told the slot is taken.
      for (;;) {
        const status = await getIngestStatus().catch(() => null);
        if (!status?.busy) break;
        patch(item.id, {
          status: "waiting",
          message: "Another paper is being processed. Waiting for it to finish…",
        });
        await sleep(BUSY_RECHECK_MS);
      }

      patch(item.id, { status: "uploading", progress: 0, message: undefined });

      let job: IngestJob;
      try {
        job = await uploadPaper(item.file, (fraction) =>
          patch(item.id, { progress: fraction }),
        );
      } catch (error) {
        if (error instanceof ApiError && error.code === "busy") {
          // Lost a race for the slot: go back to waiting and try again.
          patch(item.id, {
            status: "waiting",
            progress: 0,
            message: "Another paper is being processed. Waiting for it to finish…",
          });
          await sleep(BUSY_RECHECK_MS);
          return;
        }
        fail(item.id, error);
        return;
      }

      patch(item.id, {
        status: "processing",
        progress: 1,
        paperId: job.paper_id,
        message: undefined,
      });

      let misses = 0;
      for (;;) {
        await sleep(POLL_MS);
        try {
          const current = await getIngestJob(job.job_id);
          misses = 0;
          if (current.status !== "processing") {
            finishFromJob(item.id, current);
            return;
          }
        } catch (error) {
          if (error instanceof ApiError && error.status === 404) {
            fail(item.id, error);
            return;
          }
          misses += 1;
          if (misses >= MAX_POLL_FAILURES) {
            patch(item.id, {
              status: "failed",
              message:
                "Lost contact with the API while this paper was processing. Check the Library to see whether it was added before trying again.",
              errorCode: "network",
              retryable: false,
            });
            return;
          }
        }
      }
    },
    [fail, finishFromJob, patch],
  );

  // One item at a time: the backend runs a single ingestion at once.
  useEffect(() => {
    if (running.current) return;
    const next = items.find((item) => item.status === "waiting");
    if (!next) return;

    running.current = true;
    processItem(next)
      .catch((error) => fail(next.id, error))
      .finally(() => {
        running.current = false;
        setTick((value) => value + 1);
      });
  }, [items, tick, processItem, fail]);

  const activeCount = items.filter((item) =>
    ["waiting", "uploading", "processing"].includes(item.status),
  ).length;

  // Warn before closing the tab while uploads are in flight.
  useEffect(() => {
    if (activeCount === 0) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [activeCount]);

  const addFiles = useCallback(
    async (files: File[]) => {
      const added: UploadItem[] = [];
      const known = new Set(items.map((item) => `${item.file.name}:${item.file.size}`));

      for (const file of files) {
        const base: Omit<UploadItem, "status" | "retryable"> = {
          id: nextId.current++,
          file,
          progress: 0,
        };
        const rejected = (message: string, errorCode: string): UploadItem => ({
          ...base,
          status: "failed",
          message,
          errorCode,
          retryable: false,
        });

        const key = `${file.name}:${file.size}`;
        if (!file.name.toLowerCase().endsWith(".pdf")) {
          added.push(rejected("Only PDF files (.pdf) can be uploaded.", "not_pdf"));
        } else if (file.size === 0) {
          added.push(rejected("This file is empty.", "empty"));
        } else if (file.size > limitBytes) {
          added.push(
            rejected(
              `This file is ${formatBytes(file.size)}. The limit is ${formatBytes(limitBytes)}.`,
              "too_large",
            ),
          );
        } else if (known.has(key)) {
          added.push(rejected("This file is already in the list.", "duplicate_in_list"));
        } else {
          // A real PDF starts with "%PDF-" within its first kilobyte.
          const head = new TextDecoder("latin1").decode(
            await file.slice(0, 1024).arrayBuffer(),
          );
          if (!head.includes("%PDF-")) {
            added.push(rejected("This file isn't a PDF, even though its name ends in .pdf.", "not_pdf"));
          } else {
            known.add(key);
            added.push({ ...base, status: "waiting", retryable: false });
          }
        }
      }

      setItems((all) => [...all, ...added]);
    },
    [items, limitBytes],
  );

  const retry = useCallback(
    (id: number) =>
      patch(id, {
        status: "waiting",
        progress: 0,
        message: undefined,
        errorCode: undefined,
        retryable: false,
      }),
    [patch],
  );

  const remove = useCallback((id: number) => {
    setItems((all) =>
      all.filter(
        (item) =>
          item.id !== id || item.status === "uploading" || item.status === "processing",
      ),
    );
  }, []);

  const clearFinished = useCallback(() => {
    setItems((all) =>
      all.filter((item) => item.status !== "completed" && item.status !== "failed"),
    );
  }, []);

  const value = useMemo<UploadQueue>(
    () => ({ items, limitBytes, activeCount, addFiles, retry, remove, clearFinished }),
    [items, limitBytes, activeCount, addFiles, retry, remove, clearFinished],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useUploadQueue(): UploadQueue {
  const queue = useContext(Context);
  if (!queue) throw new Error("useUploadQueue must be used inside UploadQueueProvider");
  return queue;
}
