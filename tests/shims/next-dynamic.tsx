import React from 'react';

export default function dynamic<P extends object>(
  loader: () => Promise<{ default: React.ComponentType<P> } | React.ComponentType<P>>,
  options?: { ssr?: boolean; loading?: () => React.ReactNode },
): React.ComponentType<P> {
  return function DynamicShim(props: P) {
    const [Comp, setComp] = React.useState<React.ComponentType<P> | null>(null);
    React.useEffect(() => {
      let active = true;
      void loader().then((mod) => {
        if (!active) return;
        const resolved = typeof mod === 'function' ? mod : mod.default;
        setComp(() => resolved);
      });
      return () => {
        active = false;
      };
    }, []);
    if (!Comp) return <>{options?.loading ? options.loading() : null}</>;
    return <Comp {...props} />;
  };
}