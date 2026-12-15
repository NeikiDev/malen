export type Point = { x: number; y: number }
export type Rect = { x: number; y: number; w: number; h: number }
export type Camera = { x: number; y: number; zoom: number }

export type Theme = 'light' | 'dark'
export type Tool = 'pen' | 'eraser' | 'text' | 'arrow' | 'rect' | 'select'
export type ShapeKind = 'arrow' | 'rect'
export type ColorId = 'ink' | 'red' | 'orange' | 'green' | 'blue' | 'purple'

export type EraserMode = 'stroke' | 'area'

export type EraserPath = { kind: 'path'; points: Point[]; width: number }
export type EraserArea = { kind: 'area'; area: Rect }
export type Eraser = EraserPath | EraserArea

export type Stroke = {
  kind: 'stroke'
  points: Point[]
  color: ColorId
  width: number
  erasers?: Eraser[]
}

export type TextItem = {
  kind: 'text'
  x: number
  y: number
  text: string
  color: ColorId
  size: number
  erasers?: Eraser[]
}

export type ImageItem = {
  kind: 'image'
  x: number
  y: number
  w: number
  h: number
  bitmap: ImageBitmap
  erasers?: Eraser[]
}

export type ShapeItem = {
  kind: 'shape'
  shape: ShapeKind
  from: Point
  to: Point
  color: ColorId
  width: number
  erasers?: Eraser[]
}

export type Item = Stroke | TextItem | ImageItem | ShapeItem
