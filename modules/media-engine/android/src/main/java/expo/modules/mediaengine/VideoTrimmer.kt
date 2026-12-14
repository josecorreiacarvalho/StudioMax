package expo.modules.mediaengine

import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import androidx.media3.common.MediaItem
import androidx.media3.common.util.UnstableApi
import androidx.media3.transformer.Composition
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.Transformer
import java.io.File
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@UnstableApi
object VideoTrimmer {

    fun cortar(
        context: Context,
        uri: String,
        inicio: Double,
        fim: Double
    ): String {

        val pasta = File(
            context.cacheDir,
            "studiomax"
        )

        pasta.mkdirs()

        val arquivo = File(
            pasta,
            "video_${UUID.randomUUID()}.mp4"
        )

        val latch = CountDownLatch(1)
        val handler = Handler(Looper.getMainLooper())

        var erro: Throwable? = null
        var transformer: Transformer? = null

        handler.post {
            try {
                val mediaItem = MediaItem.Builder()
                    .setUri(Uri.parse(uri))
                    .setClippingConfiguration(
                        MediaItem.ClippingConfiguration.Builder()
                            .setStartPositionMs(
                                (inicio * 1000).toLong()
                            )
                            .setEndPositionMs(
                                (fim * 1000).toLong()
                            )
                            .build()
                    )
                    .build()

                val editedMediaItem =
                    EditedMediaItem.Builder(mediaItem)
                        .build()

                transformer = Transformer.Builder(context)
                    .addListener(
                        object : Transformer.Listener {

                            override fun onCompleted(
                                composition: Composition,
                                exportResult: ExportResult
                            ) {
                                latch.countDown()
                            }

                            override fun onError(
                                composition: Composition,
                                exportResult: ExportResult,
                                exportException: ExportException
                            ) {
                                erro = exportException
                                latch.countDown()
                            }
                        }
                    )
                    .build()

                transformer!!.start(
                    editedMediaItem,
                    arquivo.absolutePath
                )

            } catch (e: Exception) {
                erro = e
                latch.countDown()
            }
        }

        if (!latch.await(30, TimeUnit.MINUTES)) {
            handler.post {
                transformer?.cancel()
                arquivo.delete()
            }

            throw IllegalStateException(
                "Tempo limite de processamento excedido."
            )
        }

        erro?.let {
            arquivo.delete()
            throw it
        }

        check(arquivo.exists() && arquivo.length() > 0) {
            "Não foi possível gerar o vídeo."
        }

        return Uri.fromFile(arquivo).toString()
    }
}