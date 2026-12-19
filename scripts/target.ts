// The local console has its own build tree so preview never replaces the public export.
export const localRunner = process.env.FYRQO_PUBLIC_LOCAL_RUNNER === '1'
export const outputDir = (local: boolean) => (local ? '.runtime/site' : 'dist')
