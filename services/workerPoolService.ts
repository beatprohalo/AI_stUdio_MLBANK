class WorkerPool {
  private workers: Worker[] = [];
  private availableWorkers: Worker[] = [];
  private taskQueue: Array<{
    type: string;
    data: any;
    resolve: (value: any) => void;
    reject: (reason: any) => void;
  }> = [];
  private maxWorkers: number;

  constructor(workerScript: string, maxWorkers: number = navigator.hardwareConcurrency || 4) {
    this.maxWorkers = maxWorkers;
    this.initializeWorkers(workerScript);
  }

  private initializeWorkers(workerScript: string): void {
    for (let i = 0; i < this.maxWorkers; i++) {
      const worker = new Worker(new URL(workerScript, import.meta.url), { type: 'module' });
      this.workers.push(worker);
      this.availableWorkers.push(worker);

      worker.onmessage = (e: MessageEvent) => {
        this.handleWorkerMessage(worker, e);
      };

      worker.onerror = (error: ErrorEvent) => {
        console.error('Worker error:', error);
      };
    }
  }

  private handleWorkerMessage(worker: Worker, e: MessageEvent): void {
    const { type, result, error } = e.data;

    if (type === 'error') {
      console.error('Worker task error:', error);
    }

    // Return worker to available pool
    this.availableWorkers.push(worker);

    // Process next task in queue if any
    if (this.taskQueue.length > 0) {
      const nextTask = this.taskQueue.shift();
      if (nextTask) {
        this.executeTask(nextTask.type, nextTask.data, nextTask.resolve, nextTask.reject);
      }
    }
  }

  async runTask(type: string, data: any): Promise<any> {
    return new Promise((resolve, reject) => {
      if (this.availableWorkers.length > 0) {
        this.executeTask(type, data, resolve, reject);
      } else {
        // Queue the task if no workers are available
        this.taskQueue.push({ type, data, resolve, reject });
      }
    });
  }

  private executeTask(
    type: string,
    data: any,
    resolve: (value: any) => void,
    reject: (reason: any) => void
  ): void {
    const worker = this.availableWorkers.pop();
    if (!worker) return;

    const handleMessage = (e: MessageEvent) => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);

      if (e.data.type === 'error') {
        reject(new Error(e.data.error));
      } else {
        resolve(e.data.result);
      }

      // Return worker to available pool
      this.availableWorkers.push(worker);

      // Process next task in queue
      if (this.taskQueue.length > 0) {
        const nextTask = this.taskQueue.shift();
        if (nextTask) {
          this.executeTask(nextTask.type, nextTask.data, nextTask.resolve, nextTask.reject);
        }
      }
    };

    const handleError = (error: ErrorEvent) => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      reject(error);

      // Return worker to available pool
      this.availableWorkers.push(worker);
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    worker.postMessage({ type, data });
  }

  terminate(): void {
    this.workers.forEach((worker) => worker.terminate());
    this.workers = [];
    this.availableWorkers = [];
    this.taskQueue = [];
  }
}

export const analysisWorkerPool = new WorkerPool('../workers/analysisWorker.ts');
