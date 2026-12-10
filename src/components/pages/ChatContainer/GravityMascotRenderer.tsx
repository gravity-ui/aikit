import {type CSSProperties, useId} from 'react';

import {block} from '../../../utils/cn';

import type {GravityMascotProps} from './GravityMascot';
import {gravityMascotPresets, gravityMascotShapes} from './gravityMascotShapes';

const b = block('chat-container');
const blurSteps = [0, 1.5, 3, 4.5, 6];

export function GravityMascotRenderer({state, view, appearance}: GravityMascotProps) {
    const id = `gravity-mascot-${useId().replace(/:/g, '')}`;
    const role = appearance?.role ?? 'assistant';
    const preset = gravityMascotPresets[role];
    const shape = appearance?.shape ?? preset.shape;
    const blur = appearance?.blur ?? 'progressive';
    const parts = gravityMascotShapes[shape];
    const colors = appearance?.colors;
    const lastEye = parts.map((part) => Boolean(part.eye)).lastIndexOf(true);
    const bodyCenter =
        colors?.bodyCenter ?? `var(--g-aikit-mascot-body-center-color, ${preset.bodyCenter})`;
    const bodyEdge =
        colors?.bodyEdge ?? `var(--g-aikit-mascot-body-edge-color, ${preset.bodyEdge})`;
    const eyeColor = colors?.eye ?? 'var(--g-aikit-mascot-eye-color, #fff)';
    const pupilColor = colors?.pupil ?? 'var(--g-aikit-mascot-pupil-color, #000)';
    const stateClass = `${view}${state[0].toUpperCase()}${state.slice(1)}`;

    return (
        <div className={b('default-mascot', {view})} aria-hidden="true">
            <svg
                className={`g-aikit-mascot-${stateClass}`}
                data-shape={shape}
                data-state={state}
                viewBox="-80 -72 160 76"
                focusable="false"
            >
                <defs>
                    <radialGradient
                        id={`${id}-body`}
                        cx="0"
                        cy="0"
                        r="1"
                        gradientUnits="userSpaceOnUse"
                        gradientTransform="translate(-35 -53) rotate(33.6363) scale(91 74)"
                    >
                        <stop offset="2.87%" stopColor={bodyCenter} />
                        <stop offset="100%" stopColor={bodyEdge} />
                    </radialGradient>
                    {blur === 'uniform' && (
                        <filter id={`${id}-uniform`} x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur stdDeviation={2.5} />
                        </filter>
                    )}
                    {blur === 'progressive' &&
                        blurSteps.map((deviation, index) => (
                            <g key={deviation}>
                                {deviation > 0 && (
                                    <filter
                                        id={`${id}-blur-${index}`}
                                        filterUnits="userSpaceOnUse"
                                        x="-108"
                                        y="-102"
                                        width="216"
                                        height="130"
                                    >
                                        <feGaussianBlur stdDeviation={deviation} />
                                    </filter>
                                )}
                                <linearGradient
                                    id={`${id}-fade-${index}`}
                                    gradientUnits="userSpaceOnUse"
                                    x1="-72"
                                    x2="72"
                                >
                                    {blurSteps.map((stopDeviation, stop) => (
                                        <stop
                                            key={stopDeviation}
                                            offset={stop / 4}
                                            stopColor={stop === 4 - index ? '#fff' : '#000'}
                                        />
                                    ))}
                                </linearGradient>
                                <mask
                                    id={`${id}-mask-${index}`}
                                    maskUnits="userSpaceOnUse"
                                    x="-108"
                                    y="-102"
                                    width="216"
                                    height="130"
                                >
                                    <rect
                                        x="-108"
                                        y="-102"
                                        width="216"
                                        height="130"
                                        fill={`url(#${id}-fade-${index})`}
                                    />
                                </mask>
                            </g>
                        ))}
                </defs>
                {parts.map(({x, y, path, stroke, eye}, index) => {
                    const pathId = `${id}-part-${index}`;
                    const style = {
                        '--mascot-part': index,
                        '--mascot-direction': index < (parts.length - 1) / 2 ? -1 : 1,
                    } as CSSProperties;
                    return (
                        <g key={x} transform={`translate(${x} ${y})`}>
                            <g
                                className={`mascot-part${path ? ' mascot-part_body' : ''}${index === lastEye ? ' mascot-part_wink' : ''}`}
                                style={style}
                            >
                                {path && (
                                    <g className="mascot-body-motion">
                                        <g transform={`translate(${-x} ${-y})`}>
                                            <defs>
                                                <path
                                                    id={pathId}
                                                    d={path}
                                                    transform={`translate(${x} ${y})`}
                                                />
                                            </defs>
                                            <g
                                                fill={stroke ? 'none' : `url(#${id}-body)`}
                                                stroke={stroke ? `url(#${id}-body)` : undefined}
                                                strokeWidth={stroke ? 9 : undefined}
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                {blur === 'progressive' ? (
                                                    blurSteps.map((deviation, step) => (
                                                        <g
                                                            key={deviation}
                                                            mask={`url(#${id}-mask-${step})`}
                                                        >
                                                            <use
                                                                href={`#${pathId}`}
                                                                filter={
                                                                    step
                                                                        ? `url(#${id}-blur-${step})`
                                                                        : undefined
                                                                }
                                                            />
                                                        </g>
                                                    ))
                                                ) : (
                                                    <use
                                                        href={`#${pathId}`}
                                                        filter={
                                                            blur === 'uniform'
                                                                ? `url(#${id}-uniform)`
                                                                : undefined
                                                        }
                                                    />
                                                )}
                                            </g>
                                            <use
                                                href={`#${pathId}`}
                                                className="mascot-error"
                                                fill={stroke ? 'none' : '#E5325D'}
                                                stroke={stroke ? '#E5325D' : undefined}
                                                strokeWidth={stroke ? 9 : undefined}
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </g>
                                    </g>
                                )}
                                {eye && (
                                    <g transform={`translate(${eye.x} ${eye.y})`}>
                                        <g className="mascot-eye">
                                            <circle r="13" fill={eyeColor} />
                                            {state === 'listening' && (
                                                <circle
                                                    className="mascot-listening-ring"
                                                    r="11"
                                                    fill="none"
                                                    stroke={pupilColor}
                                                    strokeWidth="2"
                                                />
                                            )}
                                            <circle
                                                className="mascot-pupil"
                                                r="6.5"
                                                fill={pupilColor}
                                            />
                                        </g>
                                    </g>
                                )}
                            </g>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}
