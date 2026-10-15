// The standalone workshop keeps its own navigation. The embedded version uses the course site.
if (new URLSearchParams(location.search).get('clase') === '1') {
  document.documentElement.classList.add('en-clase');
  window.addEventListener('DOMContentLoaded', () => {
    let previousHeight = 0;
    const report = () => {
      const height = Math.ceil(document.body.getBoundingClientRect().height);
      if (height !== previousHeight) {
        previousHeight = height;
        parent.postMessage({ type: 'enflujo:taller-height', height }, location.origin);
      }
    };
    new ResizeObserver(report).observe(document.body);
    window.addEventListener('message', (event) => {
      if (
        event.origin === location.origin &&
        event.source === parent &&
        event.data?.type === 'enflujo:taller-measure'
      ) {
        previousHeight = 0;
        report();
      }
    });
    report();
  });
}
