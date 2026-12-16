package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object VideoConverter {

    fun converter(
        context: Context,
        uri: String,
        formato: String,
        resolucao: Int,
        nome: String
    ): String {

        val extensao = formato.lowercase()

        require(
            extensao in listOf("mp4", "mkv", "avi", "mov", "webm")
        ) {
            "Formato de vídeo inválido."
        }

        require(
            resolucao in listOf(0, 1080, 720, 480, 360)
        ) {
            "Resolução inválida."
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
            .ifBlank { "video" }

        val pastaSaida = File(
            pasta,
            UUID.randomUUID().toString()
        )

        pastaSaida.mkdirs()

        val saida = File(
            pastaSaida,
            "$nomeLimpo.$extensao"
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

            val argumentos = mutableListOf(
                "-y",
                "-i", entrada.absolutePath,
                "-map", "0:v:0",
                "-map", "0:a:0?"
            )

            when (extensao) {

                "mp4", "mov", "mkv" -> {
                    argumentos.addAll(
                        listOf(
                            "-c:v", "mpeg4",
                            "-q:v", "3",
                            "-c:a", "aac",
                            "-b:a", "192k"
                        )
                    )
                }

                "avi" -> {
                    argumentos.addAll(
                        listOf(
                            "-c:v", "mpeg4",
                            "-q:v", "3",
                            "-c:a", "libmp3lame",
                            "-b:a", "192k"
                        )
                    )
                }

                "webm" -> {
                    argumentos.addAll(
                        listOf(
                            "-c:v", "libvpx-vp9",
                            "-crf", "30",
                            "-b:v", "0",
                            "-c:a", "libopus",
                            "-b:a", "128k"
                        )
                    )
                }
            }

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

            argumentos.addAll(
                listOf(
                    "-pix_fmt", "yuv420p"
                )
            )

            if (extensao == "mp4" || extensao == "mov") {

                argumentos.addAll(
                    listOf(
                        "-movflags", "+faststart"
                    )
                )
            }

            argumentos.add(saida.absolutePath)

            val sessao = FFmpegKit.executeWithArguments(
                argumentos.toTypedArray()
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível converter o vídeo."
            }

            check(saida.exists() && saida.length() > 0) {
                "O vídeo convertido não foi gerado."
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