declare module 'html-to-docx' {
  const htmlToDocx: (html: string, header?: unknown, options?: unknown) => Promise<Blob>;
  export default htmlToDocx;
}
