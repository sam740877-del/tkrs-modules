const moduleTour = document.querySelector('[data-module-tour]');
const tourButtons = moduleTour.querySelectorAll('[data-tour-target]');
const tourStages = Array.from(moduleTour.querySelectorAll('.process-stage'));
const tourSteps = moduleTour.querySelectorAll('.process-step');

function showTourStage(id) {
  const selected = tourStages.find(stage => stage.id === id);
  if (!selected) return;
  for (const stage of tourStages) stage.hidden = stage !== selected;
  for (const step of tourSteps) {
    step.setAttribute('aria-pressed', String(step.dataset.tourTarget === id));
  }
  return selected;
}

for (const button of tourButtons) {
  button.addEventListener('click', () => {
    const stage = showTourStage(button.dataset.tourTarget);
    if (!button.classList.contains('process-step')) {
      stage?.querySelector('h3').focus();
    }
  });
}

showTourStage(new URLSearchParams(location.search).get('stage'));
