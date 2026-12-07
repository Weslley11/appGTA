import { createEffect, Show } from "solid-js";
import { useApp } from "../state";

/** Shown when the map is opened from a progress link: replace this device's progress, add to it, or cancel. */
export function ProgressDialog() {
  const app = useApp();
  let dialog!: HTMLDialogElement;

  createEffect(
    () => !!app.progressOffer(),
    (open) => {
      if (open && !dialog.open) dialog.showModal();
      if (!open && dialog.open) dialog.close();
    },
  );

  const outdated = () => {
    const o = app.progressOffer();
    return o?.ok === false && o.reason === "outdated";
  };
  const offered = () => {
    const o = app.progressOffer();
    return o?.ok ? o.found.size : 0;
  };

  return (
    <dialog ref={dialog} aria-labelledby="progress-title" onClose={() => app.dismissProgress()}>
      <Show
        when={app.progressOffer()?.ok}
        fallback={
          <>
            <h3 id="progress-title">Não foi possível ler este link de progresso</h3>
            <p>
              {outdated()
                ? "Ele foi criado com uma versão antiga dos dados do mapa. Abra o mapa no outro aparelho e copie um link novo."
                : "Parece incompleto. Copie o link inteiro de novo."}
            </p>
            <div class="row">
              <button class="btn primary" type="button" onClick={() => app.dismissProgress()}>
                Fechar
              </button>
            </div>
          </>
        }
      >
        <h3 id="progress-title">Carregar o progresso deste link?</h3>
        <p>
          Encontrados no link: {offered()}. Neste aparelho: {app.found().size}.
        </p>
        <div class="row">
          <button class="btn primary" type="button" onClick={() => app.takeProgress("replace")}>
            Substituir o meu
          </button>
          <button class="btn" type="button" onClick={() => app.takeProgress("add")}>
            Somar ao meu
          </button>
          <button class="btn" type="button" onClick={() => app.dismissProgress()}>
            Cancelar
          </button>
        </div>
      </Show>
    </dialog>
  );
}
