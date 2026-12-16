package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object VideoRotator {

    fun girar(
        context: Context,
        uri: String,
        angulo: Int,
        nome: String
    ): String {

        require(angulo in listOf(90, -90, 180)) {
            "Ângulo de rotação inválido."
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
            .ifBlank { "video_girado" }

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

            val rotacao = when (angulo) {

                90 -> "transpose=clock"

                -90 -> "transpose=cclock"

                180 -> "hflip,vflip"

                else -> throw IllegalArgumentException(
                    "Rotação inválida."
                )
            }

            val filtro =
                "$rotacao," +
                "scale=trunc(iw/2)*2:trunc(ih/2)*2"

            val argumentos = arrayOf(
                "-y",
                "-i",
                entrada.absolutePath,
                "-map",
                "0:v:0",
                "-map",
                "0:a:0?",
                "-vf",
                filtro,
                "-c:v",
                "mpeg4",
                "-q:v",
                "3",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-movflags",
                "+faststart",
                saida.absolutePath
            )

            val sessao = FFmpegKit.executeWithArguments(
                argumentos
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível girar o vídeo."
            }

            check(saida.exists() && saida.length() > 0) {
                "O vídeo girado não foi gerado."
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