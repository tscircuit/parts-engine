import { expect, mock, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { createDatasheetInformationLoader } from "../lib/datasheets/create-datasheet-information-loader"
import { enrichPartCircuitJsonWithDatasheet } from "../lib/datasheets/enrich-part-circuit-json-with-datasheet"

test("reconciles datasheet metadata and cache across punctuated vs unpunctuated MPN spellings", async () => {
  const punctuatedDatasheet = {
    datasheet_id: "9bb0a071-58c6-42e8-a961-ef7599d141bc",
    chip_name: "74AHCT2G125DC,125",
    datasheet_pdf_urls: ["https://example.com/74ahct2g125.pdf"],
    ai_description: "Dual buffer/line driver",
  }

  const platformFetch = mock(async () =>
    Response.json({ datasheet: punctuatedDatasheet }),
  )
  const fetchDatasheetInformation = createDatasheetInformationLoader({
    platformFetch,
  })

  const unpunctuatedCircuit: AnyCircuitElement[] = [
    {
      type: "source_component",
      ftype: "simple_chip",
      source_component_id: "u_unpunctuated",
      name: "U1",
      manufacturer_part_number: "74AHCT2G125DC125",
    },
  ]

  const enrichedUnpunctuated = await enrichPartCircuitJsonWithDatasheet(
    {
      circuitJson: unpunctuatedCircuit,
      manufacturerPartNumber: "74AHCT2G125DC,125",
    },
    { fetchDatasheetInformation },
  )

  const attachedDatasheet = enrichedUnpunctuated.find(
    (element) => element.type === "source_datasheet",
  )
  expect(attachedDatasheet).toBeDefined()
  expect(attachedDatasheet?.manufacturer_part_number).toBe("74AHCT2G125DC,125")

  const punctuatedCircuit: AnyCircuitElement[] = [
    {
      type: "source_component",
      ftype: "simple_chip",
      source_component_id: "u_punctuated",
      name: "U2",
      manufacturer_part_number: "74AHCT2G125DC,125",
    },
  ]

  const enrichedFromCache = await enrichPartCircuitJsonWithDatasheet(
    { circuitJson: punctuatedCircuit },
    { fetchDatasheetInformation },
  )
  expect(enrichedFromCache).toHaveLength(2)
  expect(platformFetch).toHaveBeenCalledTimes(1)
})
