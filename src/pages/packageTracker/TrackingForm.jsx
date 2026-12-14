import { Button, Input, Space } from "antd";
import { forwardRef, useImperativeHandle, useState } from "react";
import useAntMessage from "../../hooks/useAntMessage";

function findTrackingNumber(text) {
  return text.match(/\bSPX[A-Z0-9]{8,}\b/i)?.[0].toUpperCase() ?? "";
}

const TrackingForm = forwardRef(function TrackingForm(
  { onSearch, loading },
  ref,
) {
  const message = useAntMessage();
  const [input, setInput] = useState("");
  const [readingClipboard, setReadingClipboard] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      setValue(value) {
        setInput((value || "").toUpperCase());
      },
      getValue() {
        return input;
      },
      clear() {
        setInput("");
      },
    }),
    [input],
  );

  async function handleReadClipboard() {
    setReadingClipboard(true);
    try {
      if (!navigator.clipboard?.readText) {
        message.error("Trình duyệt không hỗ trợ đọc clipboard.");
        return;
      }

      const trackingNumber = findTrackingNumber(
        await navigator.clipboard.readText(),
      );
      if (!trackingNumber) {
        message.info("Không tìm thấy mã SPX trong clipboard.");
        return;
      }
      setInput(trackingNumber);
      onSearch(trackingNumber);
    } finally {
      setReadingClipboard(false);
    }
  }

  function handlePaste(event) {
    const trackingNumber = findTrackingNumber(
      event.clipboardData.getData("text"),
    );
    if (!trackingNumber) return;

    event.preventDefault();
    setInput(trackingNumber);
  }

  function handleSearch() {
    const tn = input.trim();
    if (!tn) return;
    onSearch(tn);
  }

  return (
    <>
      <Space.Compact style={{ width: "100%" }}>
        <Input
          placeholder="Mã vận đơn"
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          onPaste={handlePaste}
          onPressEnter={handleSearch}
          disabled={loading}
          spellCheck={false}
          allowClear
          size="large"
        />

        <Button
          type="primary"
          size="large"
          loading={loading}
          disabled={!input.trim()}
          onClick={handleSearch}
        >
          Tra cứu
        </Button>
      </Space.Compact>
      <Button
        type="link"
        size="small"
        loading={readingClipboard}
        disabled={loading}
        onClick={handleReadClipboard}
        style={{ paddingInline: 0, marginTop: 6 }}
      >
        Dán từ clipboard
      </Button>
    </>
  );
});

export default TrackingForm;
