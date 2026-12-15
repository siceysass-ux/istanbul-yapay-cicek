declare module "heic-decode" {
  interface DecodedImage {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  }
  function decode(options: { buffer: ArrayBuffer | Uint8Array }): Promise<DecodedImage>;
  export default decode;
}
