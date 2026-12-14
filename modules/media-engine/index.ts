import { requireNativeModule } from "expo-modules-core";

const MediaEngine = requireNativeModule("MediaEngine");

export async function cortarVideo(
  uri: string,
  inicio: number,
  fim: number
): Promise<string> {
  return await MediaEngine.cortarVideo(
    uri,
    inicio,
    fim
  );
}