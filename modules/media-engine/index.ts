import { requireNativeModule } from "expo-modules-core";

const MediaEngine = requireNativeModule("MediaEngine");

export type ArquivoSelecionado = {
  uri: string;
  name: string;
};

export async function selecionarArquivo(
  tipo: "video/*" | "audio/*" | "image/*",
): Promise<ArquivoSelecionado | null> {
  return await MediaEngine.selecionarArquivo(tipo);
}

export async function cortarVideo(
  uri: string,
  inicio: number,
  fim: number,
): Promise<string> {
  return await MediaEngine.cortarVideo(uri, inicio, fim);
}