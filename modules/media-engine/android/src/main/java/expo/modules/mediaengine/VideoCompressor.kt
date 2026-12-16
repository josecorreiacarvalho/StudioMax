package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object VideoCompressor {

    fun comprimir(
        context: Context,
        uri: String,
        nivel: String,
        resolucao: Int
    ): Map<String, Any> {

        require(resolucao in listOf(0, 1080, 720, 480, 360)) {
            "Resolução inválida."
        }

        val crf = when (nivel) {
            "leve" -> 23
            "media" -> 28
            "alta" -> 33
            else -> throw IllegalArgumentException(
                "Nível de compressão inválido."
            )
        }

        val pasta = File(context.cacheDir, "studiomax")
        pasta.mkdirs()

        val entrada = File(
            pasta,
            "entrada_${UUID.randomUUID()}"
        )

        val saida = File(
            pasta,
            "comprimido_${UUID.randomUUID()}.mp4"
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

            val tamanhoOriginal = entrada.length()

            val argumentos = mutableListOf(
                "-y",
                "-i", entrada.absolutePath,
                "-map", "0:v:0",
                "-map", "0:a:0?",
                "-c:v", "libx264",
                "-preset", "fast",
                "-crf", crf.toString(),
                "-pix_fmt", "yuv420p",
                "-c:a", "aac",
                "-b:a", "128k",
                "-movflags", "+faststart"
            )

            if (resolucao > 0) {

                argumentos.addAll(
                    listOf(
                        "-vf",
                        "scale=-2:trunc(min(ih\\,$resolucao)/2)*2"
                    )
                )
            } else {

                argumentos.addAll(
                    listOf(
                        "-vf",
                        "scale=trunc(iw/2)*2:trunc(ih/2)*2"
                    )
                )
            }

            argumentos.add(saida.absolutePath)

            val sessao = FFmpegKit.executeWithArguments(
                argumentos.toTypedArray()
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível comprimir o vídeo."
            }

            check(saida.exists() && saida.length() > 0) {
                "O vídeo comprimido não foi gerado."
            }

            val tamanhoFinal = saida.length()

            val reducao = if (tamanhoOriginal > 0) {
                (1.0 - tamanhoFinal.toDouble() /
                    tamanhoOriginal.toDouble()) * 100
            } else {
                0.0
            }

            return mapOf(
                "uri" to Uri.fromFile(saida).toString(),
                "tamanhoOriginal" to tamanhoOriginal,
                "tamanhoFinal" to tamanhoFinal,
                "reducao" to reducao
            )

        } catch (erro: Exception) {

            saida.delete()
            throw erro

        } finally {

            entrada.delete()
        }
    }
}