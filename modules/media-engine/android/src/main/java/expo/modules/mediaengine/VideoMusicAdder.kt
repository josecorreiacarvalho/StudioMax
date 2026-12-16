package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.FFprobeKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object VideoMusicAdder {

    fun adicionar(
        context: Context,
        videoUri: String,
        audioUri: String,
        volumeVideo: Double,
        volumeMusica: Double,
        manterAudio: Boolean,
        repetirMusica: Boolean,
        nome: String
    ): String {

        require(volumeVideo in 0.0..2.0) {
            "Volume do vídeo inválido."
        }

        require(volumeMusica in 0.0..2.0) {
            "Volume da música inválido."
        }

        val pasta = File(
            context.cacheDir,
            "studiomax"
        )

        pasta.mkdirs()

        val video = File(
            pasta,
            "video_${UUID.randomUUID()}"
        )

        val audio = File(
            pasta,
            "audio_${UUID.randomUUID()}"
        )

        val nomeLimpo = nome
            .replace(Regex("[^\\p{L}\\p{N} _.-]"), "_")
            .trim()
            .take(100)
            .ifBlank { "video_com_musica" }

        val pastaSaida = File(
            pasta,
            UUID.randomUUID().toString()
        )

        pastaSaida.mkdirs()

        val saida = File(
            pastaSaida,
            "$nomeLimpo.mp4"
        )

        try {

            copiarArquivo(context, videoUri, video)
            copiarArquivo(context, audioUri, audio)

            val informacoes = FFprobeKit
                .getMediaInformation(video.absolutePath)
                .mediaInformation
                ?: throw IllegalStateException(
                    "Não foi possível analisar o vídeo."
                )

            val possuiAudio = informacoes.streams.any {
                it.type == "audio"
            }

            val duracao = informacoes.duration
                ?.toDoubleOrNull()
                ?: throw IllegalStateException(
                    "Não foi possível identificar a duração."
                )

            require(duracao.isFinite() && duracao > 0) {
                "Duração do vídeo inválida."
            }

            val argumentos = mutableListOf(
                "-y",
                "-i",
                video.absolutePath
            )

            if (repetirMusica) {
                argumentos.addAll(
                    listOf("-stream_loop", "-1")
                )
            }

            argumentos.addAll(
                listOf("-i", audio.absolutePath)
            )

            val filtro = if (manterAudio && possuiAudio) {

                "[0:a:0]volume=$volumeVideo[original];" +
                "[1:a:0]volume=$volumeMusica[musica];" +
                "[original][musica]" +
                "amix=inputs=2:duration=longest:" +
                "dropout_transition=0:normalize=0," +
                "apad,alimiter=limit=0.95[audio]"

            } else {

                "[1:a:0]volume=$volumeMusica," +
                "apad,alimiter=limit=0.95[audio]"
            }

            argumentos.addAll(
                listOf(
                    "-filter_complex",
                    filtro,
                    "-map",
                    "0:v:0",
                    "-map",
                    "[audio]",
                    "-c:v",
                    "copy",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "192k",
                    "-t",
                    duracao.toString(),
                    "-movflags",
                    "+faststart",
                    saida.absolutePath
                )
            )

            val sessao = FFmpegKit.executeWithArguments(
                argumentos.toTypedArray()
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível adicionar a música."
            }

            check(saida.exists() && saida.length() > 0) {
                "O vídeo não foi gerado."
            }

            return Uri.fromFile(saida).toString()

        } catch (erro: Exception) {

            saida.delete()
            pastaSaida.delete()

            throw erro

        } finally {

            video.delete()
            audio.delete()
        }
    }

    private fun copiarArquivo(
        context: Context,
        uri: String,
        destino: File
    ) {

        context.contentResolver
            .openInputStream(Uri.parse(uri))
            ?.use { input ->

                destino.outputStream().use { output ->
                    input.copyTo(output)
                }

            } ?: throw IllegalStateException(
                "Não foi possível abrir o arquivo."
            )
    }
}