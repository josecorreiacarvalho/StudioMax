package expo.modules.mediaengine

import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.provider.MediaStore
import android.provider.DocumentsContract
import java.io.File
import android.content.Intent
import android.content.ClipData

object MediaStorage {

    private fun preferencias(context: Context) =
        context.getSharedPreferences("studiomax_storage", Context.MODE_PRIVATE)

    private fun pastaSelecionada(context: Context): Uri? =
        preferencias(context).getString("pasta_uri", null)?.let { Uri.parse(it) }

    private fun nomePasta(uri: Uri): String =
        DocumentsContract.getTreeDocumentId(uri)
            .replace("primary:", "Armazenamento interno/")

    fun obterPastaDestino(context: Context): Map<String, String> {
        val uri = pastaSelecionada(context)
        return mapOf(
            "uri" to (uri?.toString() ?: ""),
            "nome" to (uri?.let { nomePasta(it) } ?: "Pastas padrão do StudioMax")
        )
    }

    fun definirPastaDestino(context: Context, uri: Uri): Map<String, String> {
        context.contentResolver.takePersistableUriPermission(
            uri,
            Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        )
        preferencias(context).edit().putString("pasta_uri", uri.toString()).apply()
        return obterPastaDestino(context)
    }

    fun restaurarPastaPadrao(context: Context): Map<String, String> {
        preferencias(context).edit().remove("pasta_uri").apply()
        return obterPastaDestino(context)
    }

    private fun salvarNaPasta(
        context: Context,
        pasta: Uri,
        uri: String,
        nome: String,
        mimeType: String
    ): Map<String, String> {
        val resolver = context.contentResolver
        val raiz = DocumentsContract.buildDocumentUriUsingTree(
            pasta, DocumentsContract.getTreeDocumentId(pasta)
        )
        val destino = DocumentsContract.createDocument(resolver, raiz, mimeType, nome)
            ?: throw IllegalStateException("Não foi possível criar o arquivo na pasta escolhida.")
        try {
            val origem = Uri.parse(uri)
            val entrada = when (origem.scheme) {
                "file" -> File(requireNotNull(origem.path)).inputStream()
                "content" -> resolver.openInputStream(origem)
                null -> File(uri).inputStream()
                else -> null
            } ?: throw IllegalStateException("Não foi possível abrir o arquivo.")
            val total = entrada.use { input ->
                val saida = resolver.openOutputStream(destino, "w")
                    ?: throw IllegalStateException("Não foi possível salvar o arquivo.")
                saida.use { input.copyTo(it) }
            }
            check(total > 0) { "O arquivo salvo está vazio." }
            var nomeFinal = nome
            resolver.query(destino, arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME),
                null, null, null)?.use {
                if (it.moveToFirst()) nomeFinal = it.getString(0) ?: nome
            }
            val caminho = nomePasta(pasta)
            return mapOf("uri" to destino.toString(), "nome" to nomeFinal,
                "pasta" to caminho, "caminho" to "$caminho/$nomeFinal", "tamanho" to total.toString())
        } catch (erro: Exception) {
            runCatching { DocumentsContract.deleteDocument(resolver, destino) }
            throw erro
        }
    }

    private fun listarPasta(context: Context, pasta: Uri): List<Map<String, String>> {
        val filhos = DocumentsContract.buildChildDocumentsUriUsingTree(
            pasta, DocumentsContract.getTreeDocumentId(pasta)
        )
        val arquivos = mutableListOf<Map<String, String>>()
        val colunas = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_SIZE,
            DocumentsContract.Document.COLUMN_LAST_MODIFIED
        )
        context.contentResolver.query(filhos, colunas, null, null, null)?.use { cursor ->
            while (cursor.moveToNext()) {
                val mime = cursor.getString(2) ?: continue
                val tipo = when {
                    mime.startsWith("video/") -> "video"
                    mime.startsWith("audio/") -> "audio"
                    mime.startsWith("image/") -> "imagem"
                    else -> continue
                }
                val uri = DocumentsContract.buildDocumentUriUsingTree(pasta, cursor.getString(0))
                val nome = cursor.getString(1) ?: "Arquivo"
                val caminho = nomePasta(pasta)
                arquivos.add(mapOf(
                    "id" to uri.toString(), "uri" to uri.toString(), "nome" to nome,
                    "tipo" to tipo, "mimeType" to mime, "tamanho" to cursor.getLong(3).toString(),
                    "data" to cursor.getLong(4).toString(), "pasta" to caminho,
                    "caminho" to "$caminho/$nome"
                ))
            }
        }
        return arquivos
    }


    fun salvar(
        context: Context,
        uri: String,
        nome: String,
        mimeType: String
    ): Map<String, String> {

        val resolver = context.contentResolver

        val (colecao, pasta) = when {

            mimeType.startsWith("video/") -> Pair(
                MediaStore.Video.Media.getContentUri(
                    MediaStore.VOLUME_EXTERNAL_PRIMARY
                ),
                "${Environment.DIRECTORY_MOVIES}/StudioMax"
            )

            mimeType.startsWith("image/") -> Pair(
                MediaStore.Images.Media.getContentUri(
                    MediaStore.VOLUME_EXTERNAL_PRIMARY
                ),
                "${Environment.DIRECTORY_PICTURES}/StudioMax"
            )

            mimeType.startsWith("audio/") -> Pair(
                MediaStore.Audio.Media.getContentUri(
                    MediaStore.VOLUME_EXTERNAL_PRIMARY
                ),
                "${Environment.DIRECTORY_MUSIC}/StudioMax"
            )

            else -> throw IllegalArgumentException(
                "Formato de arquivo não suportado."
            )
        }

        val nomeSeguro = nome
            .replace(Regex("[/\\\\]"), "_")
            .trim()

        require(nomeSeguro.isNotBlank()) {
            "Nome do arquivo inválido."
        }

        pastaSelecionada(context)?.let { destino ->
            return salvarNaPasta(context, destino, uri, nomeSeguro, mimeType)
        }

        val valores = ContentValues().apply {

            put(
                MediaStore.MediaColumns.DISPLAY_NAME,
                nomeSeguro
            )

            put(
                MediaStore.MediaColumns.MIME_TYPE,
                mimeType
            )

            put(
                MediaStore.MediaColumns.RELATIVE_PATH,
                "$pasta/"
            )

            put(
                MediaStore.MediaColumns.IS_PENDING,
                1
            )
        }

        val destino = resolver.insert(
            colecao,
            valores
        ) ?: throw IllegalStateException(
            "Não foi possível criar o arquivo."
        )

        try {

            val origem = Uri.parse(uri)

            val entrada = when (origem.scheme) {

                "file" -> File(
                    origem.path
                        ?: throw IllegalArgumentException(
                            "Caminho inválido."
                        )
                ).inputStream()

                "content" -> resolver.openInputStream(
                    origem
                )

                null -> File(uri).inputStream()

                else -> throw IllegalArgumentException(
                    "Origem do arquivo inválida."
                )

            } ?: throw IllegalStateException(
                "Não foi possível abrir o arquivo."
            )

            val total = entrada.use { input ->

                val saida = resolver.openOutputStream(
                    destino,
                    "w"
                ) ?: throw IllegalStateException(
                    "Não foi possível salvar o arquivo."
                )

                saida.use { output ->
                    input.copyTo(output)
                }
            }

            check(total > 0) {
                "O arquivo salvo está vazio."
            }

            val atualizacao = ContentValues().apply {

                put(
                    MediaStore.MediaColumns.IS_PENDING,
                    0
                )
            }

            val atualizado = resolver.update(
                destino,
                atualizacao,
                null,
                null
            )

            check(atualizado > 0) {
                "Não foi possível finalizar o salvamento."
            }

            var nomeFinal = nomeSeguro

            resolver.query(
                destino,
                arrayOf(
                    MediaStore.MediaColumns.DISPLAY_NAME
                ),
                null,
                null,
                null
            )?.use { cursor ->

                if (cursor.moveToFirst()) {
                    nomeFinal = cursor.getString(0)
                        ?: nomeSeguro
                }
            }

            return mapOf(
                "uri" to destino.toString(),
                "nome" to nomeFinal,
                "pasta" to pasta,
                "caminho" to "$pasta/$nomeFinal",
                "tamanho" to total.toString()
            )

        } catch (erro: Exception) {

            resolver.delete(
                destino,
                null,
                null
            )

            throw erro
        }
    }

    fun listarMidias(
        context: Context
    ): List<Map<String, String>> {

        val resolver = context.contentResolver

        val arquivos = mutableListOf<Map<String, String>>()

        val colecoes = listOf(

            Triple(
                MediaStore.Video.Media.getContentUri(
                    MediaStore.VOLUME_EXTERNAL_PRIMARY
                ),
                "${Environment.DIRECTORY_MOVIES}/StudioMax/",
                "video"
            ),

            Triple(
                MediaStore.Audio.Media.getContentUri(
                    MediaStore.VOLUME_EXTERNAL_PRIMARY
                ),
                "${Environment.DIRECTORY_MUSIC}/StudioMax/",
                "audio"
            ),

            Triple(
                MediaStore.Images.Media.getContentUri(
                    MediaStore.VOLUME_EXTERNAL_PRIMARY
                ),
                "${Environment.DIRECTORY_PICTURES}/StudioMax/",
                "imagem"
            )
        )

        val colunas = arrayOf(
            MediaStore.MediaColumns._ID,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.MIME_TYPE,
            MediaStore.MediaColumns.SIZE,
            MediaStore.MediaColumns.DATE_ADDED,
            MediaStore.MediaColumns.RELATIVE_PATH
        )

        for ((colecao, pasta, tipo) in colecoes) {

            val selecao =
                "${MediaStore.MediaColumns.RELATIVE_PATH} = ? AND " +
                "${MediaStore.MediaColumns.IS_PENDING} = 0 AND " +
                "${MediaStore.MediaColumns.IS_TRASHED} = 0"

            resolver.query(
                colecao,
                colunas,
                selecao,
                arrayOf(pasta),
                "${MediaStore.MediaColumns.DATE_ADDED} DESC"
            )?.use { cursor ->

                val colunaId = cursor.getColumnIndexOrThrow(
                    MediaStore.MediaColumns._ID
                )

                val colunaNome = cursor.getColumnIndexOrThrow(
                    MediaStore.MediaColumns.DISPLAY_NAME
                )

                val colunaMime = cursor.getColumnIndexOrThrow(
                    MediaStore.MediaColumns.MIME_TYPE
                )

                val colunaTamanho = cursor.getColumnIndexOrThrow(
                    MediaStore.MediaColumns.SIZE
                )

                val colunaData = cursor.getColumnIndexOrThrow(
                    MediaStore.MediaColumns.DATE_ADDED
                )

                val colunaPasta = cursor.getColumnIndexOrThrow(
                    MediaStore.MediaColumns.RELATIVE_PATH
                )

                while (cursor.moveToNext()) {

                    val id = cursor.getLong(colunaId)

                    val nome = cursor.getString(colunaNome)
                        ?: "Arquivo"

                    val mimeType = cursor.getString(colunaMime)
                        ?: "application/octet-stream"

                    val tamanho = cursor.getLong(colunaTamanho)

                    val data = cursor.getLong(colunaData) * 1000L

                    val pastaArquivo = (
                        cursor.getString(colunaPasta) ?: pasta
                    ).trimEnd('/')

                    val uri = ContentUris.withAppendedId(
                        colecao,
                        id
                    )

                    arquivos.add(
                        mapOf(
                            "id" to "$tipo:$id",
                            "uri" to uri.toString(),
                            "nome" to nome,
                            "tipo" to tipo,
                            "mimeType" to mimeType,
                            "tamanho" to tamanho.toString(),
                            "data" to data.toString(),
                            "pasta" to pastaArquivo,
                            "caminho" to "$pastaArquivo/$nome"
                        )
                    )
                }
            }
        }

        pastaSelecionada(context)?.let { pasta ->
            arquivos.addAll(listarPasta(context, pasta))
        }

        return arquivos.distinctBy { it["caminho"]?.removePrefix("Armazenamento interno/") }
            .sortedByDescending {
            it["data"]?.toLongOrNull() ?: 0L
        }
    }
    fun abrirMidia(
        context: Context,
        uri: String,
        mimeType: String
    ) {

        val arquivo = Uri.parse(uri)

        val intent = Intent(Intent.ACTION_VIEW).apply {

            setDataAndType(
                arquivo,
                mimeType
            )

            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        }

        val seletor = Intent.createChooser(
            intent,
            "Abrir arquivo com"
        ).apply {

            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
            )
        }

        context.startActivity(seletor)
    }

    fun compartilharMidia(
        context: Context,
        uri: String,
        mimeType: String
    ) {

        val arquivo = Uri.parse(uri)

        val intent = Intent(Intent.ACTION_SEND).apply {

            type = mimeType

            putExtra(
                Intent.EXTRA_STREAM,
                arquivo
            )

            clipData = ClipData.newRawUri(
                "StudioMax",
                arquivo
            )

            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        }

        val seletor = Intent.createChooser(
            intent,
            "Compartilhar arquivo"
        ).apply {

            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
            )
        }

        context.startActivity(seletor)
    }
}