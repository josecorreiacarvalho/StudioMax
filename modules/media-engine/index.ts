import { requireNativeModule } from "expo-modules-core";

const MediaEngine = requireNativeModule("MediaEngine");

export type ArquivoSelecionado = {
  uri: string;
  name: string;
};

export type TipoArquivo = "video/*" | "audio/*" | "image/*";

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
  return await MediaEngine.cortarVideo(uri, inicio, fim);
}

export async function juntarVideos(uris: string[]): Promise<string> {
  return await MediaEngine.juntarVideos(uris);
}

export type FormatoAudio = "mp3" | "m4a" | "wav" | "aac" | "flac";

export async function extrairAudio(
  uri: string,
  inicio: number,
  fim: number,
  formato: FormatoAudio,
  qualidade: number,
  nome: string,
): Promise<string> {
  return await MediaEngine.extrairAudio(
    uri,
    inicio,
    fim,
    formato,
    qualidade,
    nome,
  );
}

export type NivelCompressao = "leve" | "media" | "alta";

export type ResolucaoVideo = 0 | 1080 | 720 | 480 | 360;

export type ResultadoCompressao = {
  uri: string;
  tamanhoOriginal: number;
  tamanhoFinal: number;
  reducao: number;
};

export async function comprimirVideo(
  uri: string,
  nivel: NivelCompressao,
  resolucao: ResolucaoVideo,
): Promise<ResultadoCompressao> {
  return await MediaEngine.comprimirVideo(uri, nivel, resolucao);
}
export type FormatoVideo = "mp4" | "mkv" | "avi" | "mov" | "webm";

export async function converterVideo(
  uri: string,
  formato: FormatoVideo,
  resolucao: ResolucaoVideo,
  nome: string,
): Promise<string> {
  return await MediaEngine.converterVideo(uri, formato, resolucao, nome);
}

export async function removerAudio(uri: string, nome: string): Promise<string> {
  return await MediaEngine.removerAudio(uri, nome);
}

export async function adicionarMusica(
  videoUri: string,
  audioUri: string,
  volumeVideo: number,
  volumeMusica: number,
  manterAudio: boolean,
  repetirMusica: boolean,
  nome: string,
): Promise<string> {
  return await MediaEngine.adicionarMusica(
    videoUri,
    audioUri,
    volumeVideo,
    volumeMusica,
    manterAudio,
    repetirMusica,
    nome,
  );
}

export async function alterarVelocidade(
  uri: string,
  velocidade: number,
  nome: string,
): Promise<string> {
  return await MediaEngine.alterarVelocidade(
    uri,
    velocidade,
    nome,
  );
}

export type AnguloRotacao = 90 | -90 | 180;

export async function girarVideo(
  uri: string,
  angulo: AnguloRotacao,
  nome: string,
): Promise<string> {
  return await MediaEngine.girarVideo(
    uri,
    angulo,
    nome,
  );
}

export type FormatoImagem = "jpg" | "png";

export async function extrairImagem(
  uri: string,
  tempo: number,
  formato: FormatoImagem,
  nome: string,
): Promise<string> {
  return await MediaEngine.extrairImagem(
    uri,
    tempo,
    formato,
    nome,
  );
}

export type DirecaoEspelhamento = "horizontal" | "vertical";

export async function espelharVideo(
  uri: string,
  direcao: DirecaoEspelhamento,
  nome: string
): Promise<string> {
  return await MediaEngine.espelharVideo(
    uri,
    direcao,
    nome
  );
}

export type ResultadoSalvamento = {
  uri: string;
  nome: string;
  pasta: string;
  caminho: string;
  tamanho: string;
};

export async function salvarMidia(
  uri: string,
  nome: string,
  mimeType: string
): Promise<ResultadoSalvamento> {
  return await MediaEngine.salvarMidia(
    uri,
    nome,
    mimeType
  );
}

export type MidiaSalva = {
  id: string;
  uri: string;
  nome: string;
  tipo: "video" | "audio" | "imagem";
  mimeType: string;
  tamanho: string;
  data: string;
  pasta: string;
  caminho: string;
};

export async function listarMidias(): Promise<MidiaSalva[]> {
  return await MediaEngine.listarMidias();
}

export async function abrirMidia(
  uri: string,
  mimeType: string
): Promise<void> {
  await MediaEngine.abrirMidia(uri, mimeType);
}

export async function compartilharMidia(
  uri: string,
  mimeType: string
): Promise<void> {
  await MediaEngine.compartilharMidia(uri, mimeType);
}

export type PastaDestino = {
  uri: string;
  nome: string;
};

export async function obterPastaDestino(): Promise<PastaDestino> {
  return await MediaEngine.obterPastaDestino();
}

export async function escolherPastaDestino(): Promise<PastaDestino | null> {
  return await MediaEngine.escolherPastaDestino();
}

export async function restaurarPastaPadrao(): Promise<PastaDestino> {
  return await MediaEngine.restaurarPastaPadrao();
}