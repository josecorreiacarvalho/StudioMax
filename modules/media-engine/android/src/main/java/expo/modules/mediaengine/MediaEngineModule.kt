package expo.modules.mediaengine

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MediaEngineModule : Module() {

    override fun definition() = ModuleDefinition {

        Name("MediaEngine")

        AsyncFunction("cortarVideo") {
            uri: String,
            inicio: Double,
            fim: Double ->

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