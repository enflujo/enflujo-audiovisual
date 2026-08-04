import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import remarkEntregas from './src/lib/remark-entregas.mjs';

const [propietario = 'usuario', repositorio = 'sitio'] = process.env.GITHUB_REPOSITORY?.split('/') ?? [];
const enGitHub = process.env.GITHUB_ACTIONS === 'true';
const esPaginaDeUsuario = repositorio.endsWith('.github.io');
const direccionConfigurada = process.env.SITE_URL?.trim();

const direccionPredeterminada = esPaginaDeUsuario
  ? `https://${repositorio}`
  : `https://${propietario}.github.io/${repositorio}`;
const site = direccionConfigurada || (enGitHub ? direccionPredeterminada : 'https://ejemplo.com');
const pathname = new URL(site).pathname.replace(/\/$/, '');
const base = direccionConfigurada
  ? pathname || undefined
  : enGitHub && !esPaginaDeUsuario
    ? `/${repositorio}`
    : undefined;

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  publicDir: './estaticos',
  outDir: './publico',
  markdown: { processor: unified({ remarkPlugins: [[remarkEntregas, { base }]] }) },
  integrations: [mdx(), sitemap()],
});
