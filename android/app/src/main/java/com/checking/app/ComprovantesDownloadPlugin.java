package com.checking.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;

@CapacitorPlugin(name = "ComprovantesDownload")
public class ComprovantesDownloadPlugin extends Plugin {
    private static final int LIMITE = 1024 * 1024;
    private static final Pattern MIME = Pattern.compile("application/pdf|image/(jpeg|png|webp)");
    private static final Pattern BASE64 = Pattern.compile("[A-Za-z0-9+/]+={0,2}");
    private final AtomicBoolean salvando = new AtomicBoolean();

    @PluginMethod
    public void salvar(PluginCall call) {
        String nome = call.getString("nome");
        String mime = call.getString("mime");
        String dados = call.getString("dados");
        if (nome == null || nome.trim().isEmpty() || nome.equals(".") || nome.equals("..") ||
            nome.length() > 200 || nome.matches("(?s).*[\\\\/:*?\"<>|\\p{Cntrl}].*") ||
            mime == null || !MIME.matcher(mime).matches() || dados == null ||
            dados.length() > ((LIMITE + 2) / 3 * 4) || dados.length() % 4 != 0 ||
            !BASE64.matcher(dados).matches()) {
            call.reject("Comprovante indisponível para salvar.");
            return;
        }
        int preenchimento = dados.endsWith("==") ? 2 : dados.endsWith("=") ? 1 : 0;
        if (dados.length() / 4 * 3 - preenchimento > LIMITE) {
            call.reject("O comprovante excede o limite de 1 MB.");
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("O download neste aplicativo requer Android 10 ou superior.");
            return;
        }
        if (!salvando.compareAndSet(false, true)) {
            call.reject("Já existe um download de comprovante em andamento.");
            return;
        }
        getBridge().execute(() -> gravar(call, nome, mime, dados));
    }

    private void gravar(PluginCall call, String nome, String mime, String dados) {
        ContentResolver arquivos = getContext().getContentResolver();
        Uri destino = null;
        try {
            byte[] bytes = Base64.decode(dados, Base64.NO_WRAP);
            if (bytes.length == 0 || bytes.length > LIMITE) throw new IOException();
            ContentValues valores = new ContentValues();
            valores.put(MediaStore.MediaColumns.DISPLAY_NAME, nome);
            valores.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            valores.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            valores.put(MediaStore.MediaColumns.IS_PENDING, 1);
            destino = arquivos.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, valores);
            if (destino == null) throw new IOException();
            try (OutputStream saida = arquivos.openOutputStream(destino, "w")) {
                if (saida == null) throw new IOException();
                saida.write(bytes);
            }
            ContentValues publicado = new ContentValues();
            publicado.put(MediaStore.MediaColumns.IS_PENDING, 0);
            if (arquivos.update(destino, publicado, null, null) != 1) throw new IOException();
        } catch (IOException | RuntimeException erro) {
            if (destino != null) {
                try { arquivos.delete(destino, null, null); } catch (RuntimeException ignorado) { }
            }
            call.reject("Não foi possível salvar o comprovante em Downloads.");
            return;
        } finally {
            salvando.set(false);
        }
        Uri arquivo = destino;
        String nomeFinal = nome;
        try (Cursor cursor = arquivos.query(arquivo, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) nomeFinal = cursor.getString(0);
        } catch (RuntimeException ignorado) { }
        String nomePublicado = nomeFinal == null ? nome : nomeFinal;
        call.resolve(new JSObject().put("cancelado", false));
        getBridge().executeOnMainThread(() -> {
            Toast.makeText(getContext(), "Comprovante salvo em Downloads.", Toast.LENGTH_LONG).show();
            notificar(arquivo, nomePublicado, mime);
        });
    }

    private void notificar(Uri arquivo, String nome, String mime) {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(getContext(),
                Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            if (!getContext().getSharedPreferences("comprovantes_download", 0).getBoolean("permissao_solicitada", false)) {
                getContext().getSharedPreferences("comprovantes_download", 0).edit().putBoolean("permissao_solicitada", true).apply();
                try {
                    ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.POST_NOTIFICATIONS}, 8619);
                } catch (RuntimeException ignorado) { }
            }
            return;
        }
        try {
            NotificationManager gestor = (NotificationManager) getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE);
            gestor.createNotificationChannel(new NotificationChannel("comprovantes_download", "Downloads de comprovantes", NotificationManager.IMPORTANCE_DEFAULT));
            Intent abrir = new Intent(Intent.ACTION_VIEW).setDataAndType(arquivo, mime)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent acao = PendingIntent.getActivity(getContext(), arquivo.hashCode(), abrir,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            NotificationCompat.Builder aviso = new NotificationCompat.Builder(getContext(), "comprovantes_download")
                .setSmallIcon(android.R.drawable.stat_sys_download_done).setContentTitle("Comprovante baixado")
                .setContentText(nome).setAutoCancel(true).setContentIntent(acao);
            NotificationManagerCompat.from(getContext()).notify(arquivo.hashCode(), aviso.build());
        } catch (RuntimeException ignorado) {
            // A gravação já foi concluída; notificações não devem invalidá-la.
        }
    }
}
