declare module "lamejs" {
  export interface Mp3EncoderInstance {
    encodeBuffer(left: Int16Array, right?: Int16Array): Int8Array;
    flush(): Int8Array;
  }
  export interface Mp3EncoderStatic {
    new (channels: number, sampleRate: number, kbps: number): Mp3EncoderInstance;
  }
  const lamejs: {
    Mp3Encoder: Mp3EncoderStatic;
    WavHeader: unknown;
  };
  export default lamejs;
}
