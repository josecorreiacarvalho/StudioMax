package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object VideoMirror {

    fun espelhar(
        context: Context,
        uri: String,
        direcao: String,
        nome: String
    ): String {

        val filtro = when (direcao) {
            "horizontal" -> "hflip"
            "vertical" -> "vflip"
            else -> throw IllegalArgumentException(
                "Direção de espelhamento inválida."
            )
        }

        val pasta = File(context.cacheDir, "studiomax")
        pasta.mkdirs()

        val entrada = File(
            pasta,
            "entrada_${UUID.randomUUID()}"
        )

        val nomeLimpo = nome
            .replace(Regex("[^\\p{L}\\p{N} _.-]"), "_")
            .trim()
            .take(100)
            .ifBlank { "video_espelhado" }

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
                }
                ?: throw IllegalStateException(
                    "Não foi possível abrir o vídeo."
                )

            val argumentos = arrayOf(
                "-y",
                "-i", entrada.absolutePath,
                "-map", "0:v:0",
                "-map", "0:a:0?",
                "-vf", "$filtro,scale=trunc(iw/2)*2:trunc(ih/2)*2",
                "-c:v", "mpeg4",
                "-q:v", "3",
                "-pix_fmt", "yuv420p",
                "-c:a", "aac",
                "-b:a", "192k",
                "-movflags", "+faststart",
                saida.absolutePath
            )

            val sessao = FFmpegKit.executeWithArguments(
                argumentos
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível espelhar o vídeo."
            }

            check(saida.exists() && saida.length() > 0) {
                "O vídeo espelhado não foi gerado."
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
