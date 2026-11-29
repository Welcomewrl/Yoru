---
title: 内嵌视频、音频与脚本
description: 在 Markdown 正文里直接嵌入 video / audio / iframe 与一段内联脚本，验证内容管线对原始 HTML 与 JS 的放行。
pubDate: 2025-06-01
category: 演示
tags: ["media", "embed"]
---

## 视频

本地 `public/media/demo-video.mp4`，相对路径直接可用：

<video controls preload="metadata" src="/media/demo-video.mp4" style="width:100%;border-radius:12px">
  你的浏览器不支持内嵌视频。
</video>

## 音频

外部 HTTP 音频地址同样直接写进正文：

<audio controls preload="metadata" src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" style="width:100%">
  你的浏览器不支持内嵌音频。
</audio>

## iframe

<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" title="YouTube 示例" width="560" height="315" loading="lazy" style="max-width:100%;border:0;border-radius:12px"></iframe>

## 内联脚本

下面的脚本在文章页执行，并把结果写进这个小方块：

<div id="embed-script-demo" data-run="pending" style="padding:12px 16px;border:1px solid var(--sheet-border);border-radius:12px;font-family:var(--font-mono);font-size:12px">
  等待脚本执行…
</div>

<script>
  (function () {
    var node = document.getElementById('embed-script-demo');
    if (!node) return;
    node.dataset.run = 'done';
    node.textContent = '内联脚本已执行 · ' + new Date().toISOString();
  })();
</script>
