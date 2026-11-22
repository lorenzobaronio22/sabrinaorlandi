for (const form of document.querySelectorAll<HTMLFormElement>('form[data-enhance]')) {
  form.addEventListener('submit', async (event) => {
    if (!form.reportValidity()) return;
    event.preventDefault();
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const status = form.querySelector<HTMLElement>('.response')!;
    const data = new FormData(form);
    const body: Record<string, string | string[]> = Object.fromEntries(
      [...data.entries()].map(([key, value]) => [key, String(value)]),
    );
    if (form.action.endsWith('/api/newsletter')) {
      body.interest = data.getAll('interest').map(String);
    }
    button.disabled = true;
    status.textContent = 'Invio in corso…';
    try {
      const response = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result: { message?: string } = await response.json();
      status.textContent = result.message || 'Non è stato possibile completare l’iscrizione. Riprova.';
      if (response.ok) form.reset();
    } catch {
      status.textContent = 'Non è stato possibile completare l’iscrizione. Riprova.';
    } finally {
      button.disabled = false;
    }
  });
}
