import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkBreaks from "remark-breaks";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";

import "katex/dist/katex.min.css";
import "highlight.js/styles/atom-one-dark.css";

export default function MarkdownView({ source }) {
  return (
    <ReactMarkdown
      // 확장 문법들
      remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
      rehypePlugins={[
        rehypeKatex,
        rehypeHighlight,
      ]}
      // 렌더링 커스텀
      components={{
        h1: (props) => <h1 className="text-2xl font-bold mt-6 mb-4" {...props} />,
        h2: (props) => <h2 className="text-xl font-semibold mt-5 mb-3" {...props} />,
        h3: (props) => <h3 className="text-lg font-semibold mt-4 mb-2" {...props} />,
        p: ({ node, children, ...rest }) => {
          const only = Array.isArray(children) && children.length === 1 ? children[0] : null;
          if (only && React.isValidElement(only) && only.type === "pre") {
            return only; 
          }
          return <p className="mb-2 leading-7" {...rest}>{children}</p>;
        },
        a:  (props) => <a className="text-blue-600 underline" target="_blank" rel="noreferrer" {...props} />,
        ul: (props) => <ul className="list-disc pl-6 my-2 space-y-1" {...props} />,
        ol: (props) => <ol className="list-decimal pl-6 my-2 space-y-1" {...props} />,
        li: (props) => <li className="ml-1" {...props} />,
        blockquote: (props) => (
          <blockquote className="border-l-4 pl-3 my-3 italic text-gray-700" {...props} />
        ),
        table: (props) => <table className="my-4 border-collapse table-auto w-full" {...props} />,
        thead: (props) => <thead className="bg-gray-50" {...props} />,
        th: (props) => <th className="border px-3 py-1 text-left font-semibold" {...props} />,
        td: (props) => <td className="border px-3 py-1 align-top" {...props} />,
        img: (props) => <img className="max-w-full rounded" {...props} />,
        code({ inline, className, children, ...rest }) {
          if (inline) {
            return (
              <code className="rounded bg-gray-100 px-1 py-0.5" {...rest}>
                {children}
              </code>
            );
          }
          return (
            <pre className="overflow-x-auto rounded p-3 bg-gray-900 text-gray-100">
              <code className={className} {...rest}>{children}</code>
            </pre>
          );
        },
      }}
    >
      {source}
    </ReactMarkdown>
  );
}
