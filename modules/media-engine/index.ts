import { requireNativeModule } from "expo-modules-core";

const MediaEngine = requireNativeModule("MediaEngine");

export type ArquivoSelecionado = {
  uri: string;
  name: string;
};

export type TipoArquivo =
  | "video/*"
  | "audio/*"
  | "image/*";

export async function selecionarArquivo(
  tipo: TipoArquivo,
): Promise<ArquivoSelecionado | null> {
  return await MediaEngine.selecionarArquivo(tipo);
}

export async function selecionarArquivos(
  tipo: TipoArquivo,
): Promise<ArquivoSelecionado[]> {
  return await MediaEngine.selecionarArquivos(tipo);
}

export async function cortarVideo(
  uri: string,
  inicio: number,
  fim: number,
): Promise<string> {
  return await MediaEngine.cortarVideo(
    uri,
    inicio,
    fim,
  );
}

export async function juntarVideos(
  uris: string[],
): Promise<string> {
  return await MediaEngine.juntarVideos(uris);
}