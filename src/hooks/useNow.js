import { useEffect, useRef, useState } from "react";
export default function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  const workerRef = useRef(null);
  useEffect(() => {
    if (!active) {
      workerRef.current?.terminate();
      workerRef.current = null;
      return;
    }
    const blob = new Blob(
      [`setInterval(() => postMessage('tick'), 1000);`],
      { type: "application/javascript" }
    );
    const w = new Worker(URL.createObjectURL(blob));
    w.onmessage = () => setNow(Date.now());
    workerRef.current = w;
    return () => {
      w.terminate();
      workerRef.current = null;
    };
  }, [active]);
  return now;
}
