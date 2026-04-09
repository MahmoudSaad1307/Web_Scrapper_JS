declare module "csv-write-stream" {
  interface CsvWriterOptions {
    sendHeaders?: boolean;
  }

  interface CsvWriter {
    on(event: "error", listener: (error: Error) => void): this;
    pipe(stream: NodeJS.WritableStream): void;
    write(row: Record<string, unknown>): void;
    end(): void;
  }

  export default function csvWriter(options?: CsvWriterOptions): CsvWriter;
}
