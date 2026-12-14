export type Point = { x: number; y: number }
export type Rect = { x: number; y: number; w: number; h: number }
export type Camera = { x: number; y: number; zoom: number }

export type Theme = 'light' | 'dark'
export type Tool = 'pen' | 'eraser' | 'text' | 'arrow' | 'rect' | 'select'
export type ShapeKind = 'arrow' | 'rect'
export type ColorId = 'ink' | 'red' | 'orange' | 'green' | 'blue' | 'purple'

export type Stroke = {
  kind: 'stroke'
  points: Point[]
  color: ColorId
  width: number
  erase: boolean
}

export type TextItem = {
  kind: 'text'
  x: number
  y: number
  text: string
  color: ColorId
  size: number
}

export type ImageItem = {
  kind: 'image'
  x: number
  y: number
  w: number
  h: number
  bitmap: ImageBitmap
}

export type ShapeItem = {
  kind: 'shape'
  shape: ShapeKind
  from: Point
  to: Point
  color: ColorId
  width: number
}

export type Item = Stroke | TextItem | ImageItem | ShapeItem
