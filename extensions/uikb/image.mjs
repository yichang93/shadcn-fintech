// Use a multiple of three bytes so only the final Base64 block has padding.
export async function pngData(file) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const block = 24576
  let url = "data:image/png;base64,"
  for (let i = 0; i < bytes.length; i += block) {
    url += btoa(String.fromCharCode(...bytes.subarray(i, i + block)))
  }
  return url
}
