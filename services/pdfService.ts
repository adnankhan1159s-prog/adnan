
import { jsPDF } from "jspdf";
import { ImageFile, PdfConfig } from "../types";

export const generatePdf = async (
  images: ImageFile[], 
  config: PdfConfig,
  summaryText?: string
): Promise<Blob> => {
  const doc = new jsPDF({
    orientation: config.orientation,
    unit: "mm",
    format: config.format,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = config.margin;
  const contentWidth = pageWidth - 2 * margin;
  const contentHeight = pageHeight - 2 * margin;

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    
    // Add new page if not first
    if (i > 0) doc.addPage();

    try {
      const imgData = await getBase64Image(img.file);
      const props = doc.getImageProperties(imgData);
      
      let renderWidth = contentWidth;
      let renderHeight = (props.height * renderWidth) / props.width;

      if (renderHeight > contentHeight) {
        renderHeight = contentHeight;
        renderWidth = (props.width * renderHeight) / props.height;
      }

      const x = margin + (contentWidth - renderWidth) / 2;
      const y = margin + (contentHeight - renderHeight) / 2;

      doc.addImage(imgData, "JPEG", x, y, renderWidth, renderHeight);

      // Add Caption if available
      if (img.aiDescription) {
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(img.aiDescription, pageWidth / 2, pageHeight - 10, { align: "center" });
      }
    } catch (err) {
      console.error("Error adding image to PDF:", err);
    }
  }

  if (config.includeSummary && summaryText) {
    doc.addPage();
    doc.setFontSize(18);
    doc.setTextColor(0);
    doc.text("Document Summary", margin, margin + 10);
    doc.setFontSize(12);
    doc.setTextColor(50);
    const splitSummary = doc.splitTextToSize(summaryText, contentWidth);
    doc.text(splitSummary, margin, margin + 25);
  }

  return doc.output("blob");
};

const getBase64Image = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};
