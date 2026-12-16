package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.FFprobeKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object VideoSpeedChanger {

    fun alterar(
        context: Context,
        uri: String,
        velocidade: Double,
        nome: String
    ): String {

        require(
            velocidade in listOf(
                0.25, 0.5, 0.75, 1.0,
                1.25, 1.5, 2.0
            )
        ) {
            "Velocidade inválida."
        }

        val pasta = File(
            context.cacheDir,
            "studiomax"
        )

        pasta.mkdirs()

        val entrada = File(
            pasta,
            "entrada_${UUID.randomUUID()}"
        )

        val nomeLimpo = nome
            .replace(Regex("[^\\p{L}\\p{N} _.-]"), "_")
            .trim()
            .take(100)
            .ifBlank { "video_velocidade" }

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

            context.contentResolver
                .openInputStream(Uri.parse(uri))
                ?.use { input ->

                    entrada.outputStream().use { output ->
                        input.copyTo(output)
                    }

                } ?: throw IllegalStateException(
                    "Não foi possível abrir o vídeo."
                )

            val informacoes = FFprobeKit
                .getMediaInformation(entrada.absolutePath)
                .mediaInformation
                ?: throw IllegalStateException(
                    "Não foi possível analisar o vídeo."
                )

            val possuiAudio = informacoes.streams.any {
                it.type == "audio"
            }

            val filtroVideo =
                "setpts=PTS/$velocidade," +
                "scale=trunc(iw/2)*2:trunc(ih/2)*2"

            val argumentos = mutableListOf(
                "-y",
                "-i",
                entrada.absolutePath,
                "-map",
                "0:v:0",
                "-vf",
                filtroVideo,
                "-c:v",
                "mpeg4",
                "-q:v",
                "3",
                "-pix_fmt",
                "yuv420p"
            )

            if (possuiAudio) {

                val filtroAudio = if (velocidade == 0.25) {
                    "atempo=0.5,atempo=0.5"
                } else {
                    "atempo=$velocidade"
                }

                argumentos.addAll(
                    listOf(
                        "-map",
                        "0:a:0",
                        "-af",
                        filtroAudio,
                        "-c:a",
                        "aac",
                        "-b:a",
                        "192k"
                    )
                )

            } else {

                argumentos.add("-an")
            }

            argumentos.addAll(
                listOf(
                    "-movflags",
                    "+faststart",
                    saida.absolutePath
                )
            )

            val sessao = FFmpegKit.executeWithArguments(
                argumentos.toTypedArray()
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível alterar a velocidade."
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

            entrada.delete()
        }
    }
}