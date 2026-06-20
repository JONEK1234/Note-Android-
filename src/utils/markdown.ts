/**
 * Simple, fast, and self-contained Markdown <-> HTML translator.
 * Tailored for Note Android requirements.
 */

export function isMarkdown(text: string): boolean {
  // Simple check for Markdown elements
  const mdPatterns = [
    /^#\s+/m, // Headers
    /^\s*-\s+\[[ xX]\]/m, // Checklists
    /^\s*[-*+]\s+/m, // Bullet points
    /^\s*\d+\.\s+/m, // Numbered lists
    /\*\*.*\*\*/, // Bold
    /\*.*\*|__.*__/, // Italic
    /\[.*\]\(.*\)/, // Markdown link
    /`.*`/, // Inline code
    /```[\s\S]*```/, // Multi-line code
  ];
  return mdPatterns.some(pattern => pattern.test(text));
}

export function mdToHtml(mdText: string): string {
  if (!mdText) return '';

  let html = mdText;

  // Escape HTML tags to prevent XSS except our own structured tags if pasted in hybrid format
  html = html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks: ```language ... ```
  html = html.replace(/```([\w-]*)\n([\s\S]*?)\n```/g, (_, lang, code) => {
    return `<pre class="font-mono bg-dark-eval/10 dark:bg-light-eval/10 p-3 my-2 rounded-lg text-sm overflow-x-auto whitespace-pre border border-black/10 dark:border-white/10" data-lang="${lang}">${code}</pre>`;
  });

  // Inline code: `code`
  html = html.replace(/`([^`]+)`/g, '<code class="font-mono bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded text-red-500">$1</code>');

  // Headers: H1, H2, H3
  html = html.replace(/^#\s+(.*?)$/gm, '<h1 class="text-3xl font-bold mt-4 mb-2 tracking-tight">$1</h1>');
  html = html.replace(/^##\s+(.*?)$/gm, '<h2 class="text-2xl font-bold mt-3 mb-2 tracking-tight">$1</h2>');
  html = html.replace(/^###\s+(.*?)$/gm, '<h3 class="text-xl font-bold mt-2 mb-1">$1</h3>');

  // Checklists: - [ ] or - [x]
  html = html.replace(/^\s*-\s+\[\s\]\s+(.*?)$/gm, '<div class="flex items-start my-1"><input type="checkbox" class="w-5 h-5 rounded border-gray-300 dark:border-neutral-700 text-yellow-500 mr-2 accent-yellow-500 mt-1" /><span>$1</span></div>');
  html = html.replace(/^\s*-\s+\[[xX]\]\s+(.*?)$/gm, '<div class="flex items-start my-1"><input type="checkbox" checked class="w-5 h-5 rounded border-gray-300 dark:border-neutral-700 text-yellow-500 mr-2 accent-yellow-500 mt-1" /><span class="line-through text-gray-400">$1</span></div>');

  // Bullet Lists: - or *
  html = html.replace(/^\s*[-*+]\s+(.*?)$/gm, '<li class="list-disc ml-6 my-1">$1</li>');

  // Numbered Lists: 1.
  html = html.replace(/^\s*(\d+)\.\s+(.*?)$/gm, '<li class="list-decimal ml-6 my-1" data-index="$1">$2</li>');

  // Bold: **text** or __text__
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // Italic: *text* or _text_
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>');

  // Strikethrough: ~~text~~
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // Links: [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-yellow-600 dark:text-yellow-400 underline">$1</a>');

  // Group generic list elements together if needed (or let the browser handle it cleanly)
  // Convert standard newlines to <br> or wrap in paragraphs (taking care of existing block elements)
  const lines = html.split('\n');
  const processedLines = lines.map((line) => {
    const isBlock = /<\/?(h1|h2|h3|li|div|pre|code)/i.test(line);
    if (isBlock) return line;
    if (line.trim() === '') return '<p class="h-3"></p>'; // empty line
    return `<p class="my-1">${line}</p>`;
  });

  return processedLines.join('\n');
}

export function htmlToMd(html: string): string {
  if (!html) return '';

  let md = html;

  // Replace block containers and custom line breaks
  md = md.replace(/<p class="h-3"><\/p>/g, '\n');
  md = md.replace(/<p[^>]*>(.*?)<\/p>/g, '$1\n');
  md = md.replace(/<br\s*\/?>/g, '\n');

  // Headings
  md = md.replace(/<h1[^>]*>(.*?)<\/h1>/g, '# $1\n');
  md = md.replace(/<h2[^>]*>(.*?)<\/h2>/g, '## $1\n');
  md = md.replace(/<h3[^>]*>(.*?)<\/h3>/g, '### $1\n');

  // Checklists
  md = md.replace(/<div[^>]*>\s*<input[^>]*checkbox[^>]*checked[^>]*>\s*<span[^>]*>(.*?)<\/span>\s*<\/div>/g, '- [x] $1\n');
  md = md.replace(/<div[^>]*>\s*<input[^>]*checkbox[^>]*>\s*<span[^>]*>(.*?)<\/span>\s*<\/div>/g, '- [ ] $1\n');
  // Simple check boxes where description doesn't have styled container:
  md = md.replace(/<div[^>]*>\s*<input[^>]*checkbox[^>]*checked[^>]*>\s*(.*?)\s*<\/div>/g, '- [x] $1\n');
  md = md.replace(/<div[^>]*>\s*<input[^>]*checkbox[^>]*>\s*(.*?)\s*<\/div>/g, '- [ ] $1\n');

  // Lists
  md = md.replace(/<li class="list-disc[^>]*>(.*?)<\/li>/g, '- $1\n');
  md = md.replace(/<li class="list-decimal[^>]*>(.*?)<\/li>/g, '1. $1\n');

  // Bold & Italics & strike
  md = md.replace(/<strong[^>]*>(.*?)<\/strong>/g, '**$1**');
  md = md.replace(/<em[^>]*>(.*?)<\/em>/g, '*$1*');
  md = md.replace(/<del[^>]*>(.*?)<\/del>/g, '~~$1~~');

  // Codes
  md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/g, '```\n$1\n```\n');
  md = md.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/g, '```\n$1\n```\n');
  md = md.replace(/<code[^>]*>(.*?)<\/code>/g, '`$1`');

  // Links
  md = md.replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g, '[$2]($1)');

  // Clean raw tags (like font/color styling span) we can preserve as span or just clean
  // We'll keep color spans as is or translate them, but standard markdown does not support color.
  // We should preserve the HTML `<span style="color: ...">` inside markdown because many processors allow HTML inside MD!
  // This matches ChatGPT or custom color formatting.

  // Strip empty/unwanted attributes if necessary, resolve multiple extra newlines
  md = md.replace(/\n{3,}/g, '\n\n');

  return md.trim();
}
