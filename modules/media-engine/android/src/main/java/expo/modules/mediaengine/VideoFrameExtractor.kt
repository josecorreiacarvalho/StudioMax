package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object VideoFrameExtractor {

    fun extrair(
        context: Context,
        uri: String,
        tempo: Double,
        formato: String,
        nome: String
    ): String {

        require(tempo.isFinite() && tempo >= 0) {
            "Posição do vídeo inválida."
        }

        val extensao = formato.lowercase()

        require(extensao in listOf("jpg", "png")) {
            "Formato de imagem inválido."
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
            .ifBlank { "imagem_extraida" }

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
                "-ss",
                tempo.toString(),
                "-i",
                entrada.absolutePath,
                "-map",
                "0:v:0",
                "-frames:v",
                "1",
                "-an"
            )

            when (extensao) {

                "jpg" -> {

                    argumentos.addAll(
                        listOf(
                            "-c:v",
                            "mjpeg",
                            "-q:v",
                            "2"
                        )
                    )
                }

                "png" -> {

                    argumentos.addAll(
                        listOf(
                            "-c:v",
                            "png",
                            "-compression_level",
                            "6"
                        )
                    )
                }
            }

            argumentos.addAll(
                listOf(
                    "-f",
                    "image2",
                    "-update",
                    "1",
                    saida.absolutePath
                )
            )

            val sessao = FFmpegKit.executeWithArguments(
                argumentos.toTypedArray()
            )

            check(ReturnCode.isSuccess(sessao.returnCode)) {
                "Não foi possível extrair a imagem."
            }

            check(saida.exists() && saida.length() > 0) {
                "Nenhuma imagem foi encontrada nesta posição."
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