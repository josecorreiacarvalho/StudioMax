package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.ReturnCode
import java.io.File
import java.util.UUID

object AudioExtractor {

    fun extrair(
        context: Context,
        uri: String,
        inicio: Double,
        fim: Double,
        formato: String,
        qualidade: Int,
        nome: String
    ): String {

        val extensao = formato.lowercase()

        require(
            extensao in listOf(
                "mp3", "m4a", "wav", "aac", "flac"
            )
        ) {
            "Formato de áudio inválido."
        }

        require(inicio.isFinite() && fim.isFinite()) {
            "Intervalo inválido."
        }

        require(inicio >= 0 && fim > inicio) {
            "Selecione um intervalo válido."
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
            .ifBlank { "audio" }

        val pastaSaida = File(
            pasta,
            UUID.randomUUID().toString()
        )

        pastaSaida.mkdirs()

        val saida = File(
            pastaSaida,
            "$nomeLimpo.$extensao"
        )

        val bitrate = qualidade.coerceIn(64, 320)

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
                "-ss", inicio.toString(),
                "-i", entrada.absolutePath,
                "-t", (fim - inicio).toString(),
                "-map", "0:a:0",
                "-vn"
            )

            when (extensao) {

                "mp3" -> argumentos.addAll(
                    listOf(
                        "-c:a", "libmp3lame",
                        "-b:a", "${bitrate}k"
                    )
                )

                "m4a", "aac" -> argumentos.addAll(
                    listOf(
                        "-c:a", "aac",
                        "-b:a", "${bitrate}k"
                    )
                )

                "wav" -> argumentos.addAll(
                    listOf(
                        "-c:a", "pcm_s16le"
                    )
                )

                "flac" -> argumentos.addAll(
                    listOf(
                        "-c:a", "flac",
                        "-compression_level", "5"
                    )
                )
            }

            argumentos.add(saida.absolutePath)

            val sessao = FFmpegKit.executeWithArguments(
                argumentos.toTypedArray()
            )

            if (!ReturnCode.isSuccess(sessao.returnCode)) {

                throw IllegalStateException(
                    "Não foi possível extrair o áudio. " +
                    "Verifique se o vídeo possui uma faixa de áudio."
                )
            }

            check(
                saida.exists() && saida.length() > 0
            ) {
                "O arquivo de áudio não foi gerado."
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