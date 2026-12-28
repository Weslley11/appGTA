import { useApp } from "../state";

export function Brand() {
  const app = useApp();
  return (
    <div class="brand">
      <div>
        <h1 class="wordmark">GTA VI</h1>
        <p class="tagline">Central de mapas e guias de Leonida</p>
      </div>
      <button class="icon-btn" type="button" aria-label="Fechar painel" onClick={() => app.setPanelOpen(false)}>
        ×
      </button>
      <div class="brand-cover" role="img" aria-label="Mapa ilustrado de Leonida com marcadores de locais">
        <img src="central/leonida-card.webp" alt="" loading="lazy" />
        <div class="brand-cover-copy">
          <span class="eyebrow">GUIA INTERATIVO</span>
          <strong>Explore Leonida</strong>
          <span>Pesquise locais, marque descobertas e acompanhe seu progresso.</span>
        </div>
      </div>
    </div>
  );
}
