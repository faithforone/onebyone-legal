(() => {
  const get = id => document.getElementById(id);
  const card = get('next-example');
  const first = get('next-first');
  const second = get('next-second');
  const reset = get('next-reset');
  let waiting = false;
  let step = 0;
  function advance() {
    step++;
    if (step === 1) {
      get('next-title').textContent = 'Pack your charger';
      get('next-note').textContent = waiting
        ? 'Jo still needs an answer. Leave that task open while you pack.'
        : 'Jo has the room number. Unplug your charger and zip it into your bag.';
      first.textContent = 'Packed';
    } else {
      get('next-title').textContent = waiting ? 'Check for the room number' : 'Ready to go';
      get('next-note').textContent = waiting
        ? 'Still missing? Text Jo “I’ll meet you in the lobby.” Keep the room number on your list until you send it.'
        : 'You sent the room number and packed your charger. Leave the report for after the meeting.';
      first.hidden = true;
    }
    second.hidden = true;
    reset.hidden = false;
    (step === 1 ? first : reset).focus({preventScroll: true});
  }
  const title = get('next-title').textContent;
  const note = get('next-note').textContent;
  const sent = first.textContent;
  first.onclick = advance;
  second.onclick = () => { waiting = true; advance(); };
  reset.onclick = () => {
    step = 0;
    waiting = false;
    get('next-title').textContent = title;
    get('next-note').textContent = note;
    first.textContent = sent;
    first.hidden = second.hidden = false;
    reset.hidden = true;
    first.focus({preventScroll: true});
  };
  card.hidden = false;
  const copy = get('next-copy');
  copy.hidden = false;
  copy.onclick = async () => {
    const prompt = get('next-text');
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      get('next-status').textContent = 'Copied. Paste into your chat and add your list.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(prompt);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      get('next-status').textContent = 'Select the prompt and use Copy on your device.';
    }
  };
})();
