import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";
import { APP_JSON_LD } from "@/shared/seo";

/**
 * Documento HTML da web (renderização no servidor). Título, descrição, canônica e Open Graph vêm do
 * `generateMetadata` de cada rota (`src/shared/seo.ts`), dentro de `headNodes`.
 */
export default function Root({ children }: PropsWithChildren) {
  // Scripts, CSS e fontes do bundle chegam pelo contexto do servidor: sem renderizá-los a página fica em branco.
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="pt-BR" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#121413" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(APP_JSON_LD) }} />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
