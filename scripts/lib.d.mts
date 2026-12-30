// The parts of lib.mjs the tests use.
export function readFolder(dir: string): Map<string, Uint8Array>
export function check(files: Map<string, Uint8Array>, options?: { bundled?: boolean }): { manifest: any; digest: string; logo: string | null }
export function toAdapter(manifest: any): any
export function remoteProblem(entry: any): string | undefined
export function pack(dir: string): Promise<{ bytes: Uint8Array; digest: string; name: string }>
