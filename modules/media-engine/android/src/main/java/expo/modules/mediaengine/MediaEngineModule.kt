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
    }
}