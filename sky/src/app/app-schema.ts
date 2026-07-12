import { defineToolcraft } from "@/toolcraft/runtime";

export const appSchema = defineToolcraft({
  canvas: {
    enabled: true,
    renderScale: {
      defaultValue: 1,
      enabled: true,
      max: 2,
      min: 1,
      step: 0.25,
    },
    size: {
      height: 1080,
      unit: "px",
      width: 1920,
    },
    sizing: {
      mode: "editable-output",
    },
    upload: false,
  },
  export: {
    png: {
      background: "include",
    },
  },
  panels: {
    controls: {
      sections: [
        {
          controls: {
            dpr: {
              defaultValue: "0.7",
              description:
                "Matches the CodePen renderer pixel-ratio control before Toolcraft resolution scale is applied.",
              label: "DPR",
              options: [
                { label: "0.5", value: "0.5" },
                { label: "0.7", value: "0.7" },
                { label: "1", value: "1" },
                { label: "2", value: "2" },
              ],
              orderRole: "advanced",
              performanceReason:
                "DPR changes the WebGL backing pixels used by the shader preview.",
              performanceRole: "workload",
              target: "render.dpr",
              type: "select",
            },
          },
          title: "System",
        },
        {
          controls: {
            luminance: {
              defaultValue: 5.1,
              label: "Luminance",
              max: 15,
              min: 0.1,
              orderRole: "strength",
              performanceReason:
                "Luminance updates a shader uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "visual.luminance",
              type: "slider",
            },
            grain: {
              defaultValue: 0.04,
              label: "Grain",
              max: 0.2,
              min: 0,
              orderRole: "detail",
              performanceReason:
                "Grain updates a shader uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.01,
              target: "visual.grain",
              type: "slider",
            },
          },
          title: "Light & Visuals",
        },
        {
          controls: {
            cover: {
              defaultValue: 0.72,
              label: "Cover",
              max: 1,
              min: 0,
              orderRole: "strength",
              performanceReason:
                "Cover updates the shader cloud density threshold without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.05,
              target: "cloud.cover",
              type: "slider",
            },
            haze: {
              defaultValue: 0.65,
              label: "Haze",
              max: 1,
              min: 0,
              orderRole: "strength",
              performanceReason:
                "Haze blends the spectral shader glow toward cloud tint through uniforms only.",
              performanceRole: "responsiveness",
              step: 0.05,
              target: "cloud.haze",
              type: "slider",
            },
            puffSpan: {
              defaultValue: 0.85,
              label: "Puff span",
              max: 2.5,
              min: 0.25,
              orderRole: "detail",
              performanceReason:
                "Puff span updates the shader cloud-noise frequency without changing loop count.",
              performanceRole: "responsiveness",
              step: 0.05,
              target: "cloud.puffSpan",
              type: "slider",
            },
            softness: {
              defaultValue: 1.4,
              label: "Softness",
              max: 2.5,
              min: 0.2,
              orderRole: "detail",
              performanceReason:
                "Softness updates the shader cloud edge curve without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "cloud.softness",
              type: "slider",
            },
          },
          title: "Cloud Shape",
        },
        {
          controls: {
            solidity: {
              defaultValue: 1.1,
              label: "Solidity",
              max: 3,
              min: 0.5,
              orderRole: "detail",
              performanceReason:
                "Solidity updates the shader density curve without changing iteration count.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "engine.solidity",
              type: "slider",
            },
            precision: {
              defaultValue: 0.5,
              label: "Precision",
              max: 1,
              min: 0.1,
              orderRole: "detail",
              performanceReason:
                "Precision changes ray step length and visible surface density in the shader.",
              performanceRole: "responsiveness",
              step: 0.05,
              target: "engine.precision",
              type: "slider",
            },
            iterations: {
              defaultValue: 28.6,
              label: "Iterations",
              max: 80,
              min: 10,
              orderRole: "detail",
              performanceReason:
                "Ray iterations directly changes the shader loop workload.",
              performanceRole: "workload",
              step: 1,
              target: "engine.iterations",
              type: "slider",
            },
          },
          title: "Fractal Engine",
        },
        {
          controls: {
            speed: {
              defaultValue: 1,
              description: "Matches the original CodePen Time Scale control.",
              label: "Flow rate",
              max: 5,
              min: 0,
              orderRole: "strength",
              performanceReason:
                "Time scale updates the shader time uniform and preserves the autonomous reference loop.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "scene.flowRate",
              type: "slider",
            },
            passes: {
              defaultValue: 2,
              label: "AA passes",
              max: 2,
              min: 1,
              orderRole: "advanced",
              performanceReason:
                "AA passes multiplies the nested shader render-pass workload.",
              performanceRole: "workload",
              step: 1,
              target: "render.passes",
              type: "slider",
              variant: "discrete",
            },
          },
          title: "Performance & Time",
        },
        {
          controls: {
            camX: {
              defaultValue: 2.8,
              label: "Position X",
              max: 10,
              min: -5,
              orderRole: "spatial",
              performanceReason:
                "Camera X updates a shader uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "camera.x",
              type: "slider",
            },
            camY: {
              defaultValue: -1,
              label: "Position Y",
              max: 5,
              min: -5,
              orderRole: "spatial",
              performanceReason:
                "Camera Y updates a shader uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "camera.y",
              type: "slider",
            },
            camPitch: {
              defaultValue: -0.38,
              label: "Pitch",
              max: 1.5,
              min: -1.5,
              orderRole: "spatial",
              performanceReason:
                "Pitch updates a shader rotation uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.01,
              target: "camera.pitch",
              type: "slider",
            },
            camFov: {
              defaultValue: 2.5,
              label: "FOV",
              max: 5,
              min: 0.5,
              orderRole: "spatial",
              performanceReason:
                "FOV updates a shader camera uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "camera.fov",
              type: "slider",
            },
            camShiftX: {
              defaultValue: 1,
              label: "Pan X",
              max: 5,
              min: -2,
              orderRole: "spatial",
              performanceReason:
                "Pan X updates a shader camera uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "camera.shiftX",
              type: "slider",
            },
            camShiftY: {
              defaultValue: 1,
              label: "Pan Y",
              max: 5,
              min: -2,
              orderRole: "spatial",
              performanceReason:
                "Pan Y updates a shader camera uniform without changing render workload.",
              performanceRole: "responsiveness",
              step: 0.1,
              target: "camera.shiftY",
              type: "slider",
            },
          },
          title: "Camera",
        },
        {
          controls: {
            includeBackground: {
              defaultValue: true,
              description:
                "Controls preview and PNG background visibility while the shader glow remains visible.",
              label: "Include",
              orderRole: "primary",
              performanceReason:
                "Background inclusion changes compositing without changing shader workload.",
              performanceRole: "responsiveness",
              target: "export.includeBackground",
              type: "switch",
            },
            background: {
              defaultValue: "#000000",
              label: false,
              orderRole: "color",
              performanceReason:
                "Background color updates a shader compositing uniform.",
              performanceRole: "responsiveness",
              target: "scene.background",
              type: "color",
            },
          },
          layoutGroups: [
            {
              columns: 2,
              controls: ["includeBackground", "background"],
              layout: "inline",
            },
          ],
          title: "Background",
        },
        {
          controls: {
            imageFormat: {
              defaultValue: "png",
              label: "Format",
              options: [
                { label: "PNG", value: "png" },
                { label: "JPG", value: "jpg" },
              ],
              orderRole: "input",
              performanceReason:
                "Image format changes export encoding, not preview workload.",
              performanceRole: "responsiveness",
              target: "export.image.format",
              type: "select",
            },
            imageResolution: {
              defaultValue: "4k",
              label: "Export size",
              options: [
                { label: "2K", value: "2k" },
                { label: "4K", value: "4k" },
                { label: "8K", value: "8k" },
              ],
              orderRole: "input",
              performanceReason:
                "Image resolution changes export pixel dimensions.",
              performanceRole: "workload",
              target: "export.image.resolution",
              type: "select",
            },
          },
          layoutGroups: [
            {
              columns: 2,
              controls: ["imageFormat", "imageResolution"],
              layout: "inline",
            },
          ],
          title: "Image Export",
        },
        {
          actionGroup: "primary",
          controls: {
            outputActions: {
              actions: [
                {
                  icon: "upload-simple",
                  label: "Export PNG",
                  value: "export-png",
                },
              ],
              target: "output.actions",
              type: "panelActions",
            },
          },
        },
      ],
      title: "Scene Settings",
    },
  },
  settingsTransfer: {
    appId: "highway-to-heaven",
    fileName: "highway-to-heaven-settings",
  },
  toolbar: {
    history: true,
    radar: true,
    zoom: true,
  },
});
