// src/scripts/code-copy.js — copy-to-clipboard behaviour for code blocks.
(function () {
  if (typeof window === 'undefined' || window.__yoruCodeCopy) {
    return;
  }
  window.__yoruCodeCopy = true;

  var RESET_MS = 1600;
  var SUCCESS_TEXT = '已复制';
  var FAILURE_TEXT = '复制失败，请手动选择代码';

  function statusNode() {
    return document.querySelector('[data-code-copy-status]');
  }

  function announce(message, copied, failed) {
    var status = statusNode();
    if (status) {
      status.textContent = message;
    }
    return { copied: copied, failed: failed };
  }

  function resetLater(button) {
    var previous = button.__yoruCopyTimer;
    if (previous) {
      clearTimeout(previous);
    }
    button.__yoruCopyTimer = setTimeout(function () {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-copy-error');
      var status = statusNode();
      if (status) {
        status.textContent = '';
      }
      button.__yoruCopyTimer = null;
    }, RESET_MS);
  }

  function mark(button, copied) {
    if (copied) {
      button.setAttribute('data-copied', 'true');
      button.removeAttribute('data-copy-error');
      announce(SUCCESS_TEXT, true, false);
    } else {
      button.removeAttribute('data-copied');
      button.setAttribute('data-copy-error', 'true');
      announce(FAILURE_TEXT, false, true);
    }
    resetLater(button);
  }

  /** Legacy fallback for browsers without the async clipboard API. */
  function copyWithTextarea(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.insetBlockStart = '-1000px';
    document.body.appendChild(area);
    area.select();
    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(area);
    return copied;
  }

  function copy(button) {
    var block = button.closest('[data-code-block]');
    var code = block ? block.querySelector('code') : null;
    if (!code) {
      mark(button, false);
      return;
    }

    var text = code.textContent || '';
    text = text.replace(/\n$/, '');

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        function () {
          mark(button, true);
        },
        function () {
          mark(button, copyWithTextarea(text));
        },
      );
      return;
    }

    mark(button, copyWithTextarea(text));
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    var button = target.closest('[data-code-copy]');
    if (!button) {
      return;
    }
    event.preventDefault();
    copy(button);
  });
})();
