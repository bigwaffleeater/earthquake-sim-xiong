/* Assignment 3: Earthquake Visualization
 * Concept and C++ implementation by Daniel Keefe and TAs, 2012+
 * GopherGfx implementation by Evan Suma Rosenberg <suma@umn.edu> 2022
 * License: Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International
 * PUBLIC DISTRIBUTION OF SOURCE CODE OUTSIDE OF CSCI 4611 IS PROHIBITED
 */

import * as gfx from 'gophergfx'
import { Vector2, Vector3, Quaternion } from 'gophergfx';
import { EarthquakeMarker } from './EarthquakeMarker';
import { EarthquakeRecord } from './EarthquakeRecord';

export class Earth extends gfx.Node3
{
    private earthMesh: gfx.MorphMesh3;

    public globeMode: boolean;

    // Rotation variables for wizard functionality
    public naturalRotation: Quaternion;
    public mouseRotation: Quaternion;

    constructor()
    {
        // Call the superclass constructor
        super();

        this.earthMesh = new gfx.MorphMesh3();

        this.globeMode = false;

        // Default natural rotation is the earth's axial tilt
        this.naturalRotation = Quaternion.makeRotationZ(-23.4 * Math.PI / 180); 
        
        this.mouseRotation = new Quaternion();
    }

    public initialize(): void
    {
         // Initialize texture: you can change to a lower-res texture here if needed
        // Note that this won't display properly until you assign texture coordinates to the mesh
        this.earthMesh.material.texture = new gfx.Texture('./assets/earth-2k.png');

        // These parameters determine the appearance in the wireframe and vertex display modes
        this.earthMesh.material.ambientColor.set(0, 1, 1);
        this.earthMesh.material.pointSize = 10;
        
        // This disables mipmapping, which makes the texture appear sharper
        this.earthMesh.material.texture.setMinFilter(true, false);   

        // Add the mesh as a child of this node
        this.add(this.earthMesh);
    }


    // The flat map and sphere meshes should both have the same resolution.
    // The assignment handout uses n = number of columns, and m = number of rows.
    // In this routine, let's assume both values are the same:
    //   n = meshResolution
    //   m = meshResolution
    public createMesh(meshResolution: number): void
    {
        // Part 1: Creating the Flat Map Mesh
        // As part of your solution, please complete the convertLatLongToPlane() method
        // that comes later in this class, and use it here to help you calculate the
        // vertex positions for the flat map mesh. 
        const mapVertices: Vector3[] = [];
        const mapNormals: Vector3[] = [];
        const indices: number[] = [];
        const texCoords: number[] = [];


        for (let row = 0; row <= meshResolution; row++) {
            for (let col = 0; col <= meshResolution; col++) {
                // Rescaling meshResolution to PI (radian correlates to longitude)
                const x = gfx.MathUtils.rescale(col, 0, meshResolution, -Math.PI, Math.PI);
                
                // Rescaling meshResolution to PI/2 (radian/2 correlates to latitude)
                const y = gfx.MathUtils.rescale(row, 0, meshResolution, -Math.PI/2, Math.PI/2);
                
                // Z is always 0 for flat map
                const z = 0;
                
                // Create and add vertex
                mapVertices.push(new Vector3(x, y, z));
                
                // Push normal vector for lighting
                mapNormals.push(new Vector3(0, 0, 1));

                const u = col / meshResolution;
                const v = 1 - (row / meshResolution);
                texCoords.push(u, v);
            }
        }


        // Applying map texture to map mesh
        for (let row = 0; row < meshResolution; row++) {
            for (let col = 0; col < meshResolution; col++) {
                // indices start at (0,0); imagine as positive axis only on a x y plane
                const topLeft = (row + 1) * (meshResolution + 1) + col;
                const topRight = topLeft + 1;
                const bottomLeft  = row * (meshResolution + 1) + col;
                const bottomRight = bottomLeft + 1;
                
                // bottom left triangle
                indices.push(topLeft, bottomLeft, bottomRight);
                
                // top right triangle
                indices.push(topLeft, bottomRight, topRight);
            }
        }



        // This saves the data arrays to the earth mesh
        this.earthMesh.setVertices(mapVertices, true);
        this.earthMesh.setNormals(mapNormals, true);
        this.earthMesh.setIndices(indices);
        this.earthMesh.setTextureCoordinates(texCoords);


        // Part 3: Creating the Globe Mesh
        // As part of your solution, please complete the convertLatLongToSphere() method
        // that comes later in this class, and use it here to help you calculate the
        // vertex positions for the flat map mesh. 

        // If you fill in these arrays to store the globe mesh data, you can use
        // the code below to save them in the globe mesh.  Note, the indices and
        // texture coordinates will be the same for both meshes.  So, we do not
        // need to recompute those.
        const globeVertices: Vector3[] = [];
        const globeNormals: Vector3[] = [];

        // Nested for loop 
        for (let row = 0; row <= meshResolution; row++) {
            for (let col = 0; col <= meshResolution; col++) {
                // Convert grid position to latitude/longitude
                const latitude = gfx.MathUtils.rescale(row, 0, meshResolution, -90, 90);
                const longitude = gfx.MathUtils.rescale(col, 0, meshResolution, -180, 180);
                
                // Convert 2d plane coordinates 3d sphere coordinates
                const vertex = this.convertLatLongToSphere(latitude, longitude);
                globeVertices.push(vertex);
                
                // Define vector normals for lighting so texture can be viewed on globe
                const normal = vertex.clone();
                normal.normalize();
                globeNormals.push(normal);
            }
        }




        // This saves the data arrays to the earth mesh
        this.earthMesh.setMorphTargetVertices(globeVertices, true);
        this.earthMesh.setMorphTargetNormals(globeNormals, true);

        // Recompute the wireframe after the mesh geometry is updated
        this.earthMesh.material.updateWireframeBuffer(this.earthMesh);
    }


    public update(deltaTime: number) : void
    {
        // Part 4: Morphing Between the Map and Globe
        // this.earthMesh is a GopherGfx MorphMesh object.  So, it already knows how to morph
        // between the two sets of vertices using lerp.  However, we need to set the current
        // state for the morph by setting the this.earthMesh.morphAlpha value.
        
        // this.earthMesh.morphAlpha should be set to 0 when in flat map mode and 1 when in 
        // globe mode.  However, to get a smooth morph, you will want to adjust the value
        // gradually based on the elapsed time.

        const morphSpeed = 1.0;

        if (this.globeMode) {
            // if globeMode turned on, turn map into globe
            this.earthMesh.morphAlpha += morphSpeed * deltaTime;

            // If morphAlpha goes over 1, it will morph over itself and go beyond a sphere
            if (this.earthMesh.morphAlpha > 1) {
                this.earthMesh.morphAlpha = 1;
            }
            
            // Mouse controls for globe
            this.rotation.copy(this.mouseRotation);

        } 
        else {
            // if globeMode turned off, turn globe into map. globeMode is off by default
            this.earthMesh.morphAlpha -= morphSpeed * deltaTime;
        
            // Make sure map doesn't stretch and go beyond limits
            if (this.earthMesh.morphAlpha < 0) {
                this.earthMesh.morphAlpha = 0;
            }
            
            // Resets the map position to default to avoid 
            this.rotation.copy(new gfx.Quaternion());

        }
        

    }


    public createEarthquake(record: EarthquakeRecord)
    {
        // Part 5: Creating the Earthquake Markers
        // This shows how to create an earthquake and add it to the Earth, but you will still
        // need to set the quake's positions for the map and globe and set its color based on
        // the quake's magnitude.
        const duration = 12 * 30 * 24 * 60 * 60;  // approx number of milliseconds in 1 year

        // Create separate Earthquake points for Map and Globe
        const mapPos = this.convertLatLongToPlane(record.latitude, record.longitude);
        const globePos = this.convertLatLongToSphere(record.latitude, record.longitude); // no scale/offset needed

        const earthquake = new EarthquakeMarker(mapPos, globePos, record, duration);

        // Create linear interpolation scale for earthquake blip color
        const low  = new gfx.Color(1, 1, 0); // yellow
        const high = new gfx.Color(1, 0, 0); // red
        const color = low.clone();
        color.lerp(low, high, record.normalizedMagnitude);

        const mat = earthquake.material as gfx.MorphMaterial;
        mat.diffuseColor.copy(color);

        this.add(earthquake);
        }


    public animateEarthquakes(currentTime : number)
    {
        // This code removes earthquake markers after their life has expired
        this.children.forEach((earthquake: gfx.Node3) => {
            if (earthquake instanceof EarthquakeMarker) {
                const playbackLife = (earthquake as EarthquakeMarker).getPlaybackLife(currentTime);

                if (playbackLife >= 1) {
                    // The earthquake has exceeded its lifespan and should be moved from the scene
                    earthquake.remove();
                }
                else {
                    // Part 6: Morphing the Earthquake Positions

                    earthquake.position.lerp(earthquake.mapPosition, earthquake.globePosition, this.earthMesh.morphAlpha);

                    
                    // Linear interpolization for size of earthquake
                    const earthquakeMagnitudeMin = 0.1;
                    const earthquakeMagnitudeMax = 1;
                    const base = gfx.MathUtils.lerp(earthquakeMagnitudeMin, earthquakeMagnitudeMax, earthquake.normalizedMagnitude);

                    // Shrink earthquake over time
                    const shrink = gfx.MathUtils.lerp(1.0, 0.6, playbackLife); 
                    const s = base * shrink;
                    earthquake.scale.set(s, s, s);



                }
            }
        });
    }


    // Fill in this method to convert from latitude and longitude (in degrees) to a point
    // in the flat map coordinate system.
    public convertLatLongToPlane(latitude: number, longitude: number): Vector3
    {
        const lat = latitude  * Math.PI / 180;   
        const lon = longitude * Math.PI / 180;   

        return new Vector3(lon, lat, 0);
    }


    // Fill in this method to convert from latitude and longitude (in degrees) to a point
    // in the globe coordinate system.
    public convertLatLongToSphere(latitude: number, longitude: number): Vector3
    {
        const latRad = latitude * Math.PI / 180;
        const lonRad = longitude * Math.PI / 180;
        
        // Step 2: Apply spherical coordinate formulas
        const x = Math.cos(latRad) * Math.sin(lonRad);
        const y = Math.sin(latRad);
        const z = Math.cos(latRad) * Math.cos(lonRad);
        
        return new Vector3(x, y, z);
    }


    public changeDisplayMode(displayMode : string)
    {
        if (displayMode == 'Textured') {
            this.earthMesh.material.materialMode = gfx.MorphMaterialMode.SHADED;
        }
        else if (displayMode == 'Wireframe') {
            this.earthMesh.material.materialMode = gfx.MorphMaterialMode.WIREFRAME; 
        }
        else if (displayMode == 'Vertices') {
            this.earthMesh.material.materialMode = gfx.MorphMaterialMode.VERTICES;
        }
    } 
}