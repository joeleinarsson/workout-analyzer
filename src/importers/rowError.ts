export function rowError(rowIndex: number, message: string): Error {
  return new Error(`Row ${rowIndex + 2}: ${message}`);
}
