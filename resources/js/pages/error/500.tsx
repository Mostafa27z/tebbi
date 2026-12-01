import React from 'react';
import { ErrorView, ErrorViewProps } from './error-view';

export default function Error500Page(props: Partial<ErrorViewProps>) {
    return <ErrorView status={500} {...props} />;
}
