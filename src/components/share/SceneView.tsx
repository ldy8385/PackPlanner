import React from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect, Text } from 'react-native-svg';
import { gearArt } from './gearArt';
import { SCENE_WIDTH, Scene, Shape } from './scene';

/** android/app/src/main/assets/fonts 에 넣은 제목 글꼴 */
const DISPLAY_FONT = 'BlackHanSans-Regular';

const renderShape = (shape: Shape, key: number): React.JSX.Element => {
  switch (shape.kind) {
    case 'path':
      return (
        <Path
          key={key}
          d={shape.d}
          fill={shape.fill}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'rect': {
      const { x, y, width, height, radius, fill } = shape;
      return <Rect key={key} x={x} y={y} width={width} height={height} rx={radius} fill={fill} />;
    }
    case 'text': {
      const font = {
        x: shape.x,
        y: shape.y,
        fontSize: shape.size,
        fontFamily: shape.display ? DISPLAY_FONT : undefined,
        fontWeight: shape.bold ? 'bold' : 'normal',
        textAnchor: shape.anchor || 'start',
      } as const;
      return (
        <G key={key}>
          {shape.outline && (
            <Text {...font} fill={shape.outline} stroke={shape.outline} strokeWidth={shape.size * 0.2} strokeLinejoin="round">
              {shape.text}
            </Text>
          )}
          <Text {...font} fill={shape.fill}>
            {shape.text}
          </Text>
        </G>
      );
    }
    case 'clip':
      return (
        <G key={key}>
          <Defs>
            <ClipPath id={`clip${key}`}>
              <Path d={shape.clip} />
            </ClipPath>
          </Defs>
          <G clipPath={`url(#clip${key})`}>{shape.shapes.map(renderShape)}</G>
        </G>
      );
    case 'art':
      return (
        <G key={key} transform={`translate(${shape.x} ${shape.y}) scale(${shape.scale})`}>
          {gearArt[shape.name].parts.map(({ d, rect, circle, fill, stroke, strokeWidth }, i) => {
            if (rect) {
              return <Rect key={i} x={rect[0]} y={rect[1]} width={rect[2]} height={rect[3]} rx={rect[4]} fill={fill} />;
            }
            if (circle) {return <Circle key={i} cx={circle[0]} cy={circle[1]} r={circle[2]} fill={fill} />;}
            return (
              <Path
                key={i}
                d={d}
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </G>
      );
  }
};

/** 공유 이미지를 주어진 너비로 그린다 */
const SceneView: React.FC<{ scene: Scene; width: number }> = ({ scene, width }) => (
  <Svg
    width={width}
    height={(width * scene.height) / SCENE_WIDTH}
    viewBox={`0 0 ${SCENE_WIDTH} ${scene.height}`}>
    {scene.shapes.map(renderShape)}
  </Svg>
);

export default React.memo(SceneView);
