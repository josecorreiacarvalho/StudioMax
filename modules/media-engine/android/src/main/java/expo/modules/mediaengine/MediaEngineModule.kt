package expo.modules.mediaengine

import android.app.Activity
import android.content.Intent
import android.content.ComponentName
import android.provider.OpenableColumns
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MediaEngineModule : Module() {

    private var pickerPromise: Promise? = null

    private val pickerRequestCode = 8421

    override fun definition() = ModuleDefinition {

        Name("MediaEngine")

        AsyncFunction("selecionarArquivo") {
            tipo: String, promise: Promise ->

            val activity = appContext.currentActivity

            if (activity == null) {
                promise.reject(
                    "ACTIVITY_ERROR",
                    "Aplicativo indisponível.",
                    null
                )
            } else if (pickerPromise != null) {
                promise.reject(
                    "PICKER_BUSY",
                    "O seletor já está aberto.",
                    null
                )
            } else {

                pickerPromise = promise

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
                                false
                            )
                        }

                        activity.startActivityForResult(
                            intent,
                            pickerRequestCode
                        )

                    } catch (error: Exception) {

                        pickerPromise = null

                        promise.reject(
                            "ARCHIVE_ERROR",
                            "Não foi possível abrir o Archive. Verifique se está instalado e atualizado.",
                            error
                        )
                    }
                }
            }
        }

        OnActivityResult { _, result ->

            if (result.requestCode == pickerRequestCode) {

                val promise = pickerPromise

                pickerPromise = null

                if (result.resultCode != Activity.RESULT_OK) {

                    promise?.resolve(null)

                } else {

                    val uri = result.data?.data
                    val context = appContext.reactContext

                    if (uri == null || context == null) {

                        promise?.reject(
                            "FILE_ERROR",
                            "Arquivo indisponível.",
                            null
                        )

                    } else {

                        try {

                            var nome = "arquivo"

                            context.contentResolver.query(
                                uri,
                                arrayOf(OpenableColumns.DISPLAY_NAME),
                                null,
                                null,
                                null
                            )?.use { cursor ->

                                if (cursor.moveToFirst()) {
                                    nome = cursor.getString(0)
                                        ?: "arquivo"
                                }
                            }

                            promise?.resolve(
                                mapOf(
                                    "uri" to uri.toString(),
                                    "name" to nome
                                )
                            )

                        } catch (error: Exception) {

                            promise?.reject(
                                "READ_ERROR",
                                "Não foi possível ler o arquivo.",
                                error
                            )
                        }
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
    }
}