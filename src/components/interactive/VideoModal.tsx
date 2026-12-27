// VideoModal — a video in a window; on a phone held sideways it fills the screen
import { useState } from "react";
import type { InteractiveItem } from "@/types/book.types";
import { bookUrl } from "@/config/paths";
import { parseSize } from "@/utils/pageCalculations";
import { getItemKind } from "@/components/page/itemKinds";
import PopupWindow from "./PopupWindow";
import LoadProblem from "./LoadProblem";

export default function VideoModal({ item, onClose }: { item: InteractiveItem; onClose: () => void }) {
  const [failed, setFailed] = useState(false);
  const { Icon, color } = getItemKind(item);
  const { width } = parseSize(item.size);
  return (
    <PopupWindow title={item.title} Icon={Icon} color={color} size={{ width, height: Math.round((width * 9) / 16) }} isVideo onClose={onClose}>
      {failed ? (
        <LoadProblem what="This video" onRetry={() => setFailed(false)} />
      ) : (
        <video
          src={bookUrl(item.link)}
          controls
          autoPlay
          playsInline
          controlsList="nodownload"
          onContextMenu={(e) => e.preventDefault()}
          onError={() => setFailed(true)}
          className="h-full w-full bg-black object-contain"
        />
      )}
    </PopupWindow>
  );
}
