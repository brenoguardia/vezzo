package expo.modules.vezzolive

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

private const val CHANNEL_ID = "timer-live"
private const val NOTIFICATION_ID = 7001

/** Modelo enviado pelo JS (ver `src/shared/timer-live.ts`). Tempos em ms desde a época. */
class LiveModel : Record {
  @Field var title: String = ""
  @Field var text: String = ""
  /** Cronômetro (conta para cima) a partir deste instante; ignorado se `endsAt` existir. */
  @Field var startedAt: Long? = null
  /** Contagem regressiva até este instante. */
  @Field var endsAt: Long? = null
  /** Progresso de 0 a 100, ou nulo sem barra. */
  @Field var progress: Int? = null
  /** Instante em que o progresso chega a 100; o módulo avança a barra até lá (o sistema não a anima). */
  @Field var progressEndsAt: Long? = null
  /** Texto curto (ex.: "Foco") para a Now Bar / chip de status. */
  @Field var shortText: String? = null
  /** Link aberto ao tocar (ex.: `vezzo://habit/<id>/timer`); sem ele, abre o app. */
  @Field var deepLink: String? = null
  /** Nome do canal (traduzido pelo JS). */
  @Field var channelName: String = "Timer"
  /** Remove a notificação sozinha depois deste tempo (ms): o app fechado não consegue trocar de fase. */
  @Field var timeoutAfterMs: Long? = null
}

class VezzoLiveModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw CodedException("NO_CONTEXT", "Contexto indisponível", null)

  private val manager: NotificationManager
    get() = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  override fun definition() = ModuleDefinition {
    Name("VezzoLive")

    /** `true` se o sistema aceita notificações promovidas (Android 16 QPR2+ e permitido pelo usuário). */
    Function("canPostPromoted") {
      if (Build.VERSION.SDK_INT < 36) return@Function false
      try {
        manager.canPostPromotedNotifications()
      } catch (_: Throwable) {
        false
      }
    }

    Function("show") { model: LiveModel ->
      ensureChannel(model.channelName)
      manager.notify(NOTIFICATION_ID, build(model))
      scheduleProgress(model, System.currentTimeMillis())
    }

    Function("end") {
      stopProgress()
      manager.cancel(NOTIFICATION_ID)
    }

    OnDestroy { stopProgress() }
  }

  // A barra de progresso é estática: só muda quando a notificação é reenviada. Enquanto o processo vive, este
  // temporizador recalcula o avanço linear e reenvia; se o Android encerrar o processo, a barra congela (o relógio
  // continua certo, pois é do sistema).
  private val handler = Handler(Looper.getMainLooper())
  private var tick: Runnable? = null

  private fun stopProgress() {
    tick?.let { handler.removeCallbacks(it) }
    tick = null
  }

  private fun scheduleProgress(model: LiveModel, from: Long) {
    stopProgress()
    val endsAt = model.progressEndsAt ?: return
    val start = (model.progress ?: return).coerceIn(0, 100)
    if (endsAt <= from || start >= 100) return
    val step = ((endsAt - from) / (100 - start).coerceAtLeast(1)).coerceIn(1000L, 30_000L)
    val runnable = object : Runnable {
      override fun run() {
        val now = System.currentTimeMillis()
        val ratio = ((now - from).toDouble() / (endsAt - from)).coerceIn(0.0, 1.0)
        val next = (start + (100 - start) * ratio).toInt().coerceIn(0, 100)
        val updated = LiveModel().also {
          it.title = model.title
          it.text = model.text
          it.startedAt = model.startedAt
          it.endsAt = model.endsAt
          it.progress = next
          it.shortText = model.shortText
          it.deepLink = model.deepLink
          it.channelName = model.channelName
          it.timeoutAfterMs = model.timeoutAfterMs?.let { t -> (t - (now - from)).coerceAtLeast(1000L) }
        }
        try {
          manager.notify(NOTIFICATION_ID, build(updated))
        } catch (_: Throwable) {
          stopProgress()
          return
        }
        if (now < endsAt) handler.postDelayed(this, step)
      }
    }
    tick = runnable
    handler.postDelayed(runnable, step)
  }

  private fun ensureChannel(name: String) {
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(CHANNEL_ID, name, NotificationManager.IMPORTANCE_DEFAULT)
    channel.setSound(null, null)
    channel.enableVibration(false)
    manager.createNotificationChannel(channel)
  }

  private fun build(model: LiveModel): Notification {
    val ctx = context
    val link = model.deepLink
    val launch = if (link != null) {
      Intent(Intent.ACTION_VIEW, Uri.parse(link)).setPackage(ctx.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    } else {
      ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
    }
    val content = PendingIntent.getActivity(ctx, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val builder = Notification.Builder(ctx, CHANNEL_ID)
      .setSmallIcon(ctx.applicationInfo.icon)
      .setContentTitle(model.title)
      .setContentText(model.text)
      .setContentIntent(content)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(Notification.CATEGORY_PROGRESS)

    model.timeoutAfterMs?.let { builder.setTimeoutAfter(it) }

    val endsAt = model.endsAt
    val startedAt = model.startedAt
    when {
      endsAt != null -> builder.setWhen(endsAt).setUsesChronometer(true).setChronometerCountDown(true)
      startedAt != null -> builder.setWhen(startedAt).setUsesChronometer(true)
    }

    val progress = model.progress
    if (progress != null) {
      if (Build.VERSION.SDK_INT >= 36) {
        try {
          builder.setStyle(Notification.ProgressStyle().setProgress(progress.coerceIn(0, 100)).setProgressSegments(
            listOf(Notification.ProgressStyle.Segment(100))
          ))
        } catch (_: Throwable) {
          builder.setProgress(100, progress.coerceIn(0, 100), false)
        }
      } else {
        builder.setProgress(100, progress.coerceIn(0, 100), false)
      }
    }

    if (Build.VERSION.SDK_INT >= 36) {
      try {
        builder.setRequestPromotedOngoing(true)
        model.shortText?.let { builder.setShortCriticalText(it) }
      } catch (_: Throwable) {
        // Sem a API (SDK 36.0 ou anterior): segue como notificação em andamento comum.
      }
    }
    return builder.build()
  }
}
