package expo.modules.mediaengine

import android.app.Activity
import android.content.Intent
import android.content.ComponentName
import android.net.Uri
import android.provider.OpenableColumns
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MediaEngineModule : Module() {

    private var pickerPromise: Promise? = null
    private val pickerRequestCode = 8421
    private var pickerMultiplo = false

    private fun abrirArchive(
        tipo: String,
        multiplo: Boolean,
        promise: Promise
    ) {
        val activity = appContext.currentActivity

        if (activity == null) {
            promise.reject(
                "ACTIVITY_ERROR",
                "Aplicativo indisponível.",
                null
            )
            return
        }

        if (pickerPromise != null) {
            promise.reject(
                "PICKER_BUSY",
                "O seletor já está aberto.",
                null
            )
            return
        }

        pickerPromise = promise
        pickerMultiplo = multiplo

        activity.runOnUiThread {
            try {
                val intent = Intent(
                    "com.jcorreiacarvalho.archive.PICK_FILES"
                ).apply {
                    component = ComponentName(
                        "com.jcorreiacarvalho.archive",
                        "com.jcorreiacarvalho.archive.ArchivePickerActivity"
                    )

                    type = tipo

                    putExtra(
                        Intent.EXTRA_ALLOW_MULTIPLE,
                        multiplo
                    )
                }

                activity.startActivityForResult(
                    intent,
                    pickerRequestCode
                )

            } catch (error: Exception) {
                pickerPromise = null
                pickerMultiplo = false

                promise.reject(
                    "ARCHIVE_ERROR",
                    "Não foi possível abrir o Archive. Verifique se está instalado e atualizado.",
                    error
                )
            }
        }
    }

    private fun lerArquivo(uri: Uri): Map<String, String> {

        val context = appContext.reactContext
            ?: throw IllegalStateException(
                "Contexto Android indisponível."
            )

        var nome = "arquivo"

        context.contentResolver.query(
            uri,
            arrayOf(OpenableColumns.DISPLAY_NAME),
            null,
            null,
            null
        )?.use { cursor ->

            if (cursor.moveToFirst()) {
                nome = cursor.getString(0) ?: "arquivo"
            }
        }

        return mapOf(
            "uri" to uri.toString(),
            "name" to nome
        )
    }

    override fun definition() = ModuleDefinition {

        Name("MediaEngine")

        AsyncFunction("selecionarArquivo") {
            tipo: String, promise: Promise ->

            abrirArchive(tipo, false, promise)
        }

        AsyncFunction("selecionarArquivos") {
            tipo: String, promise: Promise ->

            abrirArchive(tipo, true, promise)
        }

        OnActivityResult { _, result ->

            if (result.requestCode == pickerRequestCode) {

                val promise = pickerPromise
                val multiplo = pickerMultiplo

                pickerPromise = null
                pickerMultiplo = false

                if (result.resultCode != Activity.RESULT_OK) {

                    if (multiplo) {
                        promise?.resolve(
                            emptyList<Map<String, String>>()
                        )
                    } else {
                        promise?.resolve(null)
                    }

                } else {

                    try {

                        val intent = result.data

                        if (multiplo) {

                            val uris = mutableListOf<Uri>()
                            val clipData = intent?.clipData

                            if (clipData != null) {

                                for (i in 0 until clipData.itemCount) {

                                    val uri = clipData
                                        .getItemAt(i)
                                        .uri

                                    if (uri != null) {
                                        uris.add(uri)
                                    }
                                }

                            } else {

                                intent?.data?.let {
                                    uris.add(it)
                                }
                            }

                            val arquivos = uris
                                .distinct()
                                .map { lerArquivo(it) }

                            promise?.resolve(arquivos)

                        } else {

                            val uri = intent?.data
                                ?: intent?.clipData
                                    ?.getItemAt(0)?.uri

                            if (uri == null) {

                                promise?.reject(
                                    "FILE_ERROR",
                                    "Arquivo indisponível.",
                                    null
                                )

                            } else {

                                promise?.resolve(
                                    lerArquivo(uri)
                                )
                            }
                        }

                    } catch (error: Exception) {

                        promise?.reject(
                            "READ_ERROR",
                            "Não foi possível ler os arquivos.",
                            error
                        )
                    }
                }
            }
        }

        AsyncFunction("cortarVideo") {
            uri: String, inicio: Double, fim: Double ->

            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Contexto Android indisponível."
                )

            require(inicio >= 0 && fim > inicio) {
                "Intervalo de corte inválido."
            }

            VideoTrimmer.cortar(
                context,
                uri,
                inicio,
                fim
            )
        }

        AsyncFunction("juntarVideos") {
            uris: List<String> ->

            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Contexto Android indisponível."
                )

            require(uris.size >= 2) {
                "Selecione pelo menos dois vídeos."
            }

            VideoMerger.juntar(
                context,
                uris
            )
        }
        AsyncFunction("extrairAudio") {
            uri: String,
            inicio: Double,
            fim: Double,
            formato: String,
            qualidade: Int,
            nome: String ->

            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Contexto Android indisponível."
                )

            AudioExtractor.extrair(
                context,
                uri,
                inicio,
                fim,
                formato,
                qualidade,
                nome
            )
}
         }
}
AsyncFunction("comprimirVideo") {
    uri: String,
    nivel: String,
    resolucao: Int ->

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Contexto Android indisponível."
        )

    VideoCompressor.comprimir(
        context,
        uri,
        nivel,
        resolucao
    )
}

AsyncFunction("converterVideo") {
    uri: String,
    formato: String,
    resolucao: Int,
    nome: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Contexto Android indisponível."
        )

    VideoConverter.converter(
        context,
        uri,
        formato,
        resolucao,
        nome
    )
}

AsyncFunction("removerAudio") {
    uri: String,
    nome: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Contexto Android indisponível."
        )

    AudioRemover.remover(
        context,
        uri,
        nome
    )
}

AsyncFunction("adicionarMusica") {
    videoUri: String,
    audioUri: String,
    volumeVideo: Double,
    volumeMusica: Double,
    manterAudio: Boolean,
    repetirMusica: Boolean,
    nome: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Contexto Android indisponível."
        )

    VideoMusicAdder.adicionar(
        context,
        videoUri,
        audioUri,
        volumeVideo,
        volumeMusica,
        manterAudio,
        repetirMusica,
        nome
    )
}

AsyncFunction("alterarVelocidade") {
    uri: String,
    velocidade: Double,
    nome: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Contexto Android indisponível."
        )

    VideoSpeedChanger.alterar(
        context,
        uri,
        velocidade,
        nome
    )
}

AsyncFunction("girarVideo") {
    uri: String,
    angulo: Int,
    nome: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Contexto Android indisponível."
        )

    VideoRotator.girar(
        context,
        uri,
        angulo,
        nome
    )
}

AsyncFunction("extrairImagem") {
    uri: String,
    tempo: Double,
    formato: String,
    nome: String ->

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Contexto Android indisponível."
        )

    VideoFrameExtractor.extrair(
        context,
        uri,
        tempo,
        formato,
        nome
    )
}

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