package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object AudioRemover {

    fun remover(
        context: Context,
        uri: String,
        nome: String
    ): String {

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
            .ifBlank { "video_sem_audio" }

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

            val argumentos = arrayOf(
                "-y",
                "-i",
                entrada.absolutePath,
                "-map",
                "0:v:0",
                "-c:v",
                "copy",
                "-an",
                "-movflags",
                "+faststart",
                saida.absolutePath
            )

            val sessao = FFmpegKit.executeWithArguments(
                argumentos
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível remover o áudio deste formato de vídeo."
            }

            check(saida.exists() && saida.length() > 0) {
                "O vídeo sem áudio não foi gerado."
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